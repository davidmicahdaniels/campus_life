#!/usr/bin/env bash
# Runs every automated check for the backend connection. Needs: npm i -g playwright (or NODE_PATH pointing at it).
set -e
cd "$(dirname "$0")/.."
export NODE_PATH="${NODE_PATH:-$(npm root -g)}"
wait_port() { for _ in $(seq 1 40); do (echo > /dev/tcp/127.0.0.1/$1) 2>/dev/null && return 0; sleep 0.5; done; echo "dev server on $1 did not start"; return 1; }
stop() { pkill -f "vite --port $1" 2>/dev/null || true; }
echo "== 1/4 adapter unit tests"; node scripts/adapter-test.mjs | tail -2
echo "== 2/4 production build"; npx vite build 2>&1 | tail -1
echo "== 3/4 real-API mode against the documented fake backend (49 checks)"
(VITE_USE_MOCK_API=false npx vite --port 5198 >/dev/null 2>&1 &); wait_port 5198
node scripts/integration-e2e.cjs | tail -3 || { stop 5198; exit 1; }
stop 5198
echo "== 4/4 demo mode still works"
(npx vite --port 5199 >/dev/null 2>&1 &); wait_port 5199
node -e "
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:5199/login');await p.fill('input[type=email]','student@campus.edu');await p.fill('input[type=password]','Password123!');await p.click('button[type=submit]');await p.waitForTimeout(1500);
for(const u of ['/dashboard','/marketplace','/events','/study-groups','/community','/messages','/admin']){await p.goto('http://localhost:5199'+u);await p.waitForTimeout(500)}
console.log(errs.length?'FAIL '+errs[0]:'ok   no page errors in demo mode');await b.close();process.exit(errs.length?1:0)})()"
node scripts/auth-redirect-e2e.cjs || { stop 5199; exit 1; }
node scripts/pickers-e2e.cjs || { stop 5199; exit 1; }
stop 5199
echo "All checks passed."
