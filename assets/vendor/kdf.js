// 在背景執行緒把密碼算成 32 位元組的金鑰（Argon2id，hash-wasm 4.13.0）
importScripts('argon2.umd.min.js');
onmessage = async ({ data: { pw, salt, m, t, p } }) => {
  try {
    const key = await hashwasm.argon2id({ password: pw, salt, memorySize: m, iterations: t, parallelism: p, hashLength: 32, outputType: 'binary' });
    postMessage({ key });
  } catch (e) { postMessage({ error: String(e) }); }
};
