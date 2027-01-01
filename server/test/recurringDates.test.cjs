const {test}=require('node:test');
const assert=require('node:assert/strict');
const {advanceRecurringDate:advance}=require('../utils/recurringDates');
for(const [date,frequency,expected] of [['2027-01-31','monthly','2027-02-28'],['2028-01-31','monthly','2028-02-29'],['2028-02-29','yearly','2029-02-28'],['2026-12-29','weekly','2027-01-05'],['2026-12-31','monthly','2027-01-31'],['2027-04-30','monthly','2027-05-30'],['2027-02-28','monthly','2027-03-28'],['2027-01-15','yearly','2028-01-15']]) test(`${date} ${frequency}`,()=>assert.equal(advance(date,frequency),expected));
test('unsupported frequency rejected',()=>assert.throws(()=>advance('2027-01-01','daily')));
