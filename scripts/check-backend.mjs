import fs from 'node:fs/promises';import {execFileSync} from 'node:child_process';
for(const folder of ['backend/src','shared'])for(const file of await fs.readdir(folder))if(file.endsWith('.js'))execFileSync(process.execPath,['--check',`${folder}/${file}`],{stdio:'inherit'});console.log('Backend/shared JavaScript syntax passed.');
