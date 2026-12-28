import test from 'node:test';
import assert from 'node:assert/strict';
import {
  summarize,
  monthParams,
  passwordPattern,
  amountPattern,
  categories,
  categoryLabel,
  categoriesFor,
  unwrap,
} from '../src/app/contracts.ts';

test('aggregates fractional rupees in paise and orders by spending', () => {
  const result = summarize({ FOOD: 0.1, RENT: 0.2, BILLS: 0 });
  assert.equal(result.total, 0.3);
  assert.deepEqual(
    result.rows.map((r) => r.category),
    ['RENT', 'FOOD'],
  );
  assert.equal(summarize({ FOOD: 12.340000000000002 }).total, 12.34);
});
test('empty and invalid breakdowns', () => {
  assert.deepEqual(summarize({}), { total: 0, rows: [] });
  assert.throws(() => summarize({ FOOD: -1 }));
  assert.throws(() => summarize({ FOOD: Infinity }));
});
test('API month numbering and limits', () => {
  assert.deepEqual(monthParams('2026-01'), { year: 2026, month: 1 });
  assert.deepEqual(monthParams('2026-12'), { year: 2026, month: 12 });
  for (const value of ['2026-13', '3001-01', '2026-00']) assert.throws(() => monthParams(value));
});
test('validates the backend password requirements', () => {
  assert.ok(passwordPattern.test('Example!1'));
  for (const s of ['Example1', 'Example 1!', 'example1!', 'Ab1!'])
    assert.ok(!passwordPattern.test(s));
});
test('enforces the decimal shape before conversion', () => {
  for (const s of ['0.01', '9999999999.99', '1']) assert.ok(amountPattern.test(s));
  for (const s of ['1e3', '12345678901', '0.001', '-5']) assert.ok(!amountPattern.test(s));
});
test('maps the 19 enum values to human-readable labels', () => {
  assert.equal(new Set(categories).size, 19);
  assert.equal(categoryLabel('HOSPITAL_BILLS'), 'Hospital bills');
});

test('income is available only for income entries', () => {
  assert.deepEqual(categoriesFor('INCOME'), ['INCOME']);
  assert.deepEqual(
    categoriesFor('EXPENSE'),
    categories.filter((c) => c !== 'INCOME'),
  );
  assert.equal(categoryLabel('INCOME'), 'Income');
});
test('supports omitted error fields and rejects missing or null payloads', () => {
  assert.equal(unwrap({ success: true, data: 0 }), 0);
  assert.throws(() => unwrap({ success: false, error: 'Rejected' }));
  assert.throws(() => unwrap({ success: true }));
  assert.throws(() => unwrap({ success: true, data: null }));
});
