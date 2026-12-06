// يولّد games/<id>.html لكل منشور في data/posts.json:  node tools/build.js
// (تطبيق الأدمن يولّد هذه الصفحات تلقائياً عند النشر)
const fs=require('fs'),path=require('path');const root=path.join(__dirname,'..');
const {posts}=JSON.parse(fs.readFileSync(path.join(root,'data/posts.json'),'utf8'));
const shell=require(path.join(root,'tools/shell.js'));
fs.mkdirSync(path.join(root,'games'),{recursive:true});
for(const f of fs.readdirSync(path.join(root,'games')))if(f.endsWith('.html'))fs.unlinkSync(path.join(root,'games',f));
for(const p of posts)fs.writeFileSync(path.join(root,'games',p.id+'.html'),shell(p.id,p.title));
console.log('built',posts.length,'pages');
