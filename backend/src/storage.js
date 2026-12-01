import fs from 'node:fs/promises';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
// Replace this adapter with object storage without changing API ownership checks.
export function localStorage(root){const directory=path.resolve(root);return {async put(buffer,extension){await fs.mkdir(directory,{recursive:true,mode:0o700});const name=`${randomUUID()}.${extension}`;await fs.writeFile(path.join(directory,name),buffer,{flag:'wx',mode:0o600});return name;},async read(name){return fs.readFile(path.join(directory,path.basename(name)));},async remove(name){await fs.unlink(path.join(directory,path.basename(name))).catch(e=>{if(e.code!=='ENOENT')throw e;});}};}
