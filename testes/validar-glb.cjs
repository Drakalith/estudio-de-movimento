'use strict';
const fs=require('node:fs');
const gltf=require('gltf-validator');
const name=process.argv[2];if(!name)throw Error('Informe o caminho do GLB a conferir.');
(async()=>{
 const report=await gltf.validateBytes(new Uint8Array(fs.readFileSync(name)),{uri:require('node:path').basename(name),maxIssues:50});
 console.log(JSON.stringify(report,null,2));
 if(report.issues.numErrors||report.issues.numWarnings)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
