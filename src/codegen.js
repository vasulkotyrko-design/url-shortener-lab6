// Генерація випадкового короткого коду.
// Алфавіт base62: 26 великих + 26 малих літер + 10 цифр = 62 символи.
// Довжина 7 -> 62^7 ≈ 3,5 трильйона варіантів, тому збіги дуже рідкісні,
// а код неможливо вгадати перебором сусідніх значень (на відміну від 1, 2, 3...).
const { randomInt } = require('node:crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const CODE_LENGTH = 7;

function generateCode(length = CODE_LENGTH) {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    // randomInt — криптографічно стійкий генератор, рівномірний розподіл
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

module.exports = { generateCode, CODE_LENGTH };
