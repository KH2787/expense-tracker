const {test}=require('node:test');
const assert=require('node:assert/strict');
const base='http://localhost:3000';
const origin='http://localhost:5173';
// Opt-in: requests use no session and never create or modify records.
const enabled=process.env.RUN_API_TESTS==='1';
const routes=[['GET','/api/expenses'],['POST','/api/expenses'],['PUT','/api/expenses/1'],['DELETE','/api/expenses/1'],['GET','/api/income'],['POST','/api/income'],['PUT','/api/income/1'],['DELETE','/api/income/1'],['GET','/api/budgets/2027-01'],['PUT','/api/budgets/2027-01'],['GET','/api/recurring-expenses'],['POST','/api/recurring-expenses'],['POST','/api/recurring-expenses/process-due'],['PATCH','/api/recurring-expenses/1/status'],['DELETE','/api/recurring-expenses/1']];
// Use a disposable database/server for mutation-route protection tests: a regression could allow a write.
for(const [method,path] of routes) test(`${method} ${path} rejects anonymous request`,{skip:!enabled},async()=>{const r=await fetch(base+path,{method,headers:{Origin:origin},signal:AbortSignal.timeout(5000)});assert.equal(r.status,401);assert.equal(typeof (await r.json()).error,'string')});
test('anonymous session lookup',{skip:!enabled},async()=>{const r=await fetch(base+'/api/auth/me',{signal:AbortSignal.timeout(5000)});assert.equal(r.status,401)});
test('untrusted origin rejected',{skip:!enabled},async()=>{const r=await fetch(base+'/api/expenses',{method:'POST',headers:{Origin:'https://example.invalid'},signal:AbortSignal.timeout(5000)});assert.equal(r.status,403)});
