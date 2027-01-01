const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validText,validAmount,validDate,validId} = require('../utils/validation');
for(const [value,expected] of [['Rent',true],['  Rent  ',true],['',false],['   ',false],[null,false],[123,false],['x'.repeat(255),true],['x'.repeat(256),false]]) test(`text ${JSON.stringify(value)}`,()=>assert.equal(validText(value,255),expected));
for(const [value,expected] of [[1,true],['0.01',true],['99999999.99',true],['100000000',false],[0,false],[-1,false],['1.001',false],['1e2',false],['0x10',false],['',false],[null,false],[true,false],[Infinity,false],[NaN,false]]) test(`amount ${String(value)}`,()=>assert.equal(validAmount(value),expected));
test('budget permits zero but not negative',()=>{assert.equal(validAmount(0,true),true);assert.equal(validAmount(-1,true),false)});
for(const [value,expected] of [['2028-02-29',true],['2027-02-29',false],['2027-04-31',false],['2027-12-31',true],['2027-1-01',false],['0000-01-01',false],['2027-13-01',false],[null,false]]) test(`date ${value}`,()=>assert.equal(validDate(value),expected));
for(const [value,expected] of [['1',true],['2147483647',true],['2147483648',false],['0',false],['-1',false],['1.5',false],['abc',false],['',false]]) test(`id ${value}`,()=>assert.equal(validId(value),expected));
