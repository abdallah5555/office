#!/usr/bin/env bash
# يدفع شغل التطبيق على فرع office-app في ريبو المكتب. المفتاح الخاص يفضل في الساندبوكس.
set -e
cd "$(dirname "$0")/../.."
git add -A
git -c user.email=office@zewoo.pages.dev -c user.name="Zewoo Office" commit -m "${1:-office app: update}" || echo "مفيش تغيير جديد"
GIT_SSH_COMMAND="ssh -i /home/sandbox/.office_deploy_key -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o IdentitiesOnly=yes" \
  git push git@github.com:abdallah5555/office.git office-app:office-app
git log --oneline -1
