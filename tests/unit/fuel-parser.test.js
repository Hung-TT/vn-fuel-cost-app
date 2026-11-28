import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeFuelItem,
  parseGiaxanghomnayHtml,
  parseVnNumber,
  parseWebgiaHtml
} from '../../src/services/fuel-parser.js';

describe('parseVnNumber', () => {
  it('parses dot, comma, and signed integers accurately', () => {
    assert.equal(parseVnNumber('18,390'), 18390);
    assert.equal(parseVnNumber('21.050'), 21050);
    assert.equal(parseVnNumber('-1,560'), -1560);
    assert.equal(parseVnNumber('+240'), 240);
    assert.equal(parseVnNumber('0'), 0);
    assert.equal(parseVnNumber('---'), null);
  });
});

describe('normalizeFuelItem', () => {
  it('maps Petrolimex and aggregator product labels to canonical fuel IDs', () => {
    assert.equal(normalizeFuelItem('Xăng E10 RON 95 Mức 5')?.id, 'ron95-v');
    assert.equal(normalizeFuelItem('Xăng E10 RON 95 Mức 3')?.id, 'ron95-iii');
    assert.equal(normalizeFuelItem('Xăng E5 RON 92-II')?.id, 'e5-ron92');
    assert.equal(normalizeFuelItem('Dầu DO 0,001S mức 5')?.id, 'do-0001s');
    assert.equal(normalizeFuelItem('DO 0,05S Mức 2')?.id, 'do-005s');
    assert.equal(normalizeFuelItem('Dầu hỏa 2-K')?.id, 'kerosene');
  });
});

describe('parseGiaxanghomnayHtml', () => {
  it('extracts prices, changes, and effective label from table-petro HTML', () => {
    const sampleHtml = `
      <p>Áp dụng từ 15h00 ngày 26/11/2026</p>
      <table class="table-petro w-full">
        <thead><tr><th>Xăng/dầu</th><th>Tăng giảm</th><th>Kỳ trước</th><th>Vùng 1</th><th>Vùng 2</th></tr></thead>
        <tbody>
          <tr><td><a href="#RON92II">Xăng E5 RON 92 Mức 2</a></td><td>0</td><td>-180</td><td>18,390</td><td>18,750</td></tr>
          <tr><td>Xăng E10 RON 95 Mức 5</td><td>0</td><td>-50</td><td>21,050</td><td>21,470</td></tr>
          <tr><td>Xăng E10 RON 95 Mức 3</td><td>0</td><td>-50</td><td>19,050</td><td>19,430</td></tr>
          <tr><td>DO 0,05S Mức 2</td><td>+120</td><td>-300</td><td>24,960</td><td>25,450</td></tr>
          <tr><td>Dầu hỏa 2-K</td><td>0</td><td>-1,560</td><td>24,290</td><td>24,770</td></tr>
        </tbody>
      </table>
    `;

    const parsed = parseGiaxanghomnayHtml(sampleHtml);
    assert.equal(parsed.effectiveLabel, 'Kỳ điều hành 15h00 ngày 26/11/2026');
    assert.equal(parsed.items.length, 5);
    const e5 = parsed.items.find((i) => i.id === 'e5-ron92');
    assert.equal(e5.zone1Price, 18390);
    assert.equal(e5.zone2Price, 18750);
    assert.equal(e5.changePrevious, -180);
    const do005 = parsed.items.find((i) => i.id === 'do-005s');
    assert.equal(do005.changeCurrent, 120);
  });
});

describe('parseWebgiaHtml', () => {
  it('extracts Zone 1 and Zone 2 retail prices from webgia HTML table', () => {
    const sampleHtml = `
      <table class="table table-radius table-hover">
        <thead><tr><th>Sản phẩm</th><th>Vùng 1</th><th>Vùng 2</th></tr></thead>
        <tbody>
          <tr><th><a href="#">Xăng E10 RON 95 mức 5</a></th><td>21.050</td><td>21.470</td></tr>
          <tr><th><a href="#">Xăng E10 RON 95 mức 3</a></th><td>19.050</td><td>19.430</td></tr>
          <tr><th><a href="#">Xăng E5 RON 92 mức 2</a></th><td>18.390</td><td>18.750</td></tr>
          <tr><th><a href="#">Dầu DO 0,05S mức 2</a></th><td>24.960</td><td>25.450</td></tr>
        </tbody>
      </table>
    `;

    const parsed = parseWebgiaHtml(sampleHtml);
    assert.equal(parsed.items.length, 4);
    assert.equal(parsed.items[0].zone1Price, 21050);
    assert.equal(parsed.items[0].zone2Price, 21470);
  });
});
