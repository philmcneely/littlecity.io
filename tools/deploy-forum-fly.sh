#!/bin/sh
# Put a new version of Global Village (the town forum server) up on Fly.io: build the one file,
# deploy it to the app in fly.toml (one machine, its data disk kept), and check /health answers
# with this build's codec fingerprint. By hand, after Derek's yes, like the site. Run from the
# repo root. Owner: Forum. Runbook: server/README.md, "On Fly.io".
#
#   tools/deploy-forum-fly.sh                 checks https://<app>.fly.dev/health
#   FORUM_URL=https://towns.littlecity.io tools/deploy-forum-fly.sh
#
# After a release that changes the town code, run this before tools/deploy-pages.sh.
set -eu
APP=$(sed -n 's/^app = "\(.*\)"/\1/p' fly.toml)
URL=${FORUM_URL:-https://$APP.fly.dev}
URL=${URL%/}
npm run --silent build:forum >/dev/null
WANT=$(node --disable-warning=ExperimentalWarning server/dist/forum.mjs --codec)
echo "built forum $(git rev-parse --short HEAD) (codec $WANT)"
# --ha=false: never a second machine (the data is one file on one disk).
fly deploy --ha=false
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
  sleep 2
  HAVE=$(curl -fsS --max-time 10 "$URL/health" 2>/dev/null | node -e 'let d="";process.stdin.on("data",(c)=>(d+=c)).on("end",()=>{try{const j=JSON.parse(d);process.stdout.write(j.ok===true?String(j.codec):"")}catch{}})') || HAVE=""
  if [ "$HAVE" = "$WANT" ]; then
    echo "forum is up at $URL (codec $WANT)"
    exit 0
  fi
done
echo "forum did not answer $URL/health with codec $WANT: look at 'fly logs' and 'fly status'; 'fly releases' and 'fly deploy --image <previous>' put the last version back" >&2
exit 1
