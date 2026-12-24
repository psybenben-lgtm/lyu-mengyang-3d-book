// ============================================================================
// 一次性生成「乐园私密加密信箱」RSA-OAEP (2048-bit, SHA-256) 密钥对脚本
// 使用方式：
//   cd lr-world
//   node scripts/gen-mailbox-keys.mjs
// 注意：
//   - 公钥（SPKI PEM）粘贴到 src/services/mailboxCrypto.js 的 MAILBOX_PUBLIC_KEY_PEM 常量中
//   - 私钥（PKCS#8 PEM）仅由作者在本地离线妥善保管，严禁提交到代码仓库或贴入前端代码！
// ============================================================================
import { generateKeyPairSync } from 'node:crypto';

const { publicKey, privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicExponent: 0x10001,
  publicKeyEncoding: {
    type: 'spki',
    format: 'pem',
  },
  privateKeyEncoding: {
    type: 'pkcs8',
    format: 'pem',
  },
});

console.log('========================================================================');
console.log('1) 请复制下方【公钥 SPKI PEM】并粘贴到:');
console.log('   lr-world/src/services/mailboxCrypto.js -> MAILBOX_PUBLIC_KEY_PEM');
console.log('========================================================================\n');
console.log(publicKey.trim());
console.log('\n========================================================================');
console.log('2) 请将下方【私钥 PKCS#8 PEM】妥善保存在作者本地安全位置');
console.log('   （仅在弹窗标题连点 5 次后的隐藏「作者解密导出」面板中临时粘贴使用）');
console.log('   严禁写入代码、严禁提交 Git、严禁发给他人！');
console.log('========================================================================\n');
console.log(privateKey.trim());
console.log('\n========================================================================');
