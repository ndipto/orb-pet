// Builds watcher.exe from watcher.cs with the C# compiler that comes with Windows.
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const out = path.join(__dirname, 'watcher.exe');
if (process.platform !== 'win32' || fs.existsSync(out)) process.exit(0);
const csc = ['Framework64', 'Framework'].map(f => path.join(process.env.WINDIR, 'Microsoft.NET', f, 'v4.0.30319', 'csc.exe')).find(fs.existsSync);
const done = csc && spawnSync(csc, ['/nologo', '/target:winexe', '/optimize', '/out:' + out, path.join(__dirname, 'watcher.cs')], { stdio: 'inherit' });
if (!done || done.status !== 0) console.warn('Could not build watcher.exe. The pet will run, but will not react to the PC.');
