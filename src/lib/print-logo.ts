import "server-only";
import { resolve4 } from "node:dns/promises";
import { get } from "node:https";
import { BlockList, isIP } from "node:net";
import { checkServerIdentity } from "node:tls";
import sharp from "sharp";

const maxBytes = 512_000;
const maxPixels = 1_000_000;
const signatures = { png: Buffer.from("89504e470d0a1a0a","hex"), jpeg: Buffer.from("ffd8ff","hex") };

const privateAddresses = new BlockList();
for (const [network, prefix] of [["0.0.0.0",8],["10.0.0.0",8],["100.64.0.0",10],["127.0.0.0",8],
  ["169.254.0.0",16],["172.16.0.0",12],["192.0.0.0",24],["192.0.2.0",24],["192.88.99.0",24],
  ["192.168.0.0",16],["198.18.0.0",15],["198.51.100.0",24],["203.0.113.0",24],["224.0.0.0",3]] as const) {
  privateAddresses.addSubnet(network,prefix);
}

export async function printLogo(value: string | null | undefined): Promise<Buffer | undefined> {
  if (!value) return;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || url.port || isIP(url.hostname) || !url.hostname.includes(".")) return;
    const signal = AbortSignal.timeout(2500);
    const addresses = await Promise.race([resolve4(url.hostname),new Promise<never>((_,reject) =>
      signal.addEventListener("abort",() => reject(signal.reason),{ once: true }))]);
    if (!addresses.length || addresses.some(address => isIP(address) !== 4 || privateAddresses.check(address))) return;
    // Pin the validated address, while retaining TLS validation for the original host.
    const download = await new Promise<{ bytes: Buffer; format: keyof typeof signatures } | undefined>((resolve,reject) => {
      const request = get({ hostname: addresses[0], servername: url.hostname, path: url.pathname+url.search,
        headers: { Host: url.hostname, Accept: "image/png, image/jpeg" }, agent: false, signal,
        checkServerIdentity: (_,cert) => checkServerIdentity(url.hostname,cert),
      }, response => {
        const format = /^image\/(png|jpeg)(?:;|$)/i.exec(response.headers["content-type"] ?? "")?.[1].toLowerCase();
        if (response.statusCode !== 200 || (format !== "png" && format !== "jpeg") || Number(response.headers["content-length"] ?? 0) > maxBytes
          || (response.headers["content-encoding"] && response.headers["content-encoding"] !== "identity")) {
          response.destroy(); resolve(undefined); return;
        }
        const chunks: Buffer[] = [];
        let bytes = 0;
        response.on("data", (chunk: Buffer) => {
          bytes += chunk.length;
          if (bytes > maxBytes) { response.destroy(); resolve(undefined); }
          else chunks.push(chunk);
        });
        response.on("error",reject);
        response.on("end",() => resolve({ bytes: Buffer.concat(chunks), format }));
      });
      request.on("error",reject);
    });
    if (!download) return;
    const signature = signatures[download.format];
    if (!download.bytes.subarray(0,signature.length).equals(signature)) return;
    const image = sharp(download.bytes, { limitInputPixels: maxPixels, failOn: "warning" }).timeout({ seconds: 2 });
    const info = await image.metadata();
    if (info.format !== download.format || !info.width || !info.height || info.width*info.height > maxPixels || (info.pages ?? 1) > 1) return;
    // Decode before passing the logo to PDF; rebuilding strips metadata and embedded payloads.
    return await image.rotate().resize(448,216,{ fit: "inside", withoutEnlargement: true }).png().toBuffer();
  } catch { return undefined; }
}
