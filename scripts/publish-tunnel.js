/**
 * Arte Creativo — Publicador de Túnel HTTPS Público (Desde tu PC)
 * Arranca src/app.js + abre el túnel seguro con scripts/tools/cloudflared.exe
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { startServer } = require('../src/app');

const LOCAL_CLOUDFLARED = path.join(__dirname, 'tools', 'cloudflared.exe');

function copyToClipboard(text) {
  try {
    const clip = spawn('clip', [], { stdio: ['pipe', 'ignore', 'ignore'] });
    clip.stdin.write(text);
    clip.stdin.end();
  } catch {
    // Opcional si clip no está disponible
  }
}

function printPublicBanner(publicUrl, port, localIp) {
  copyToClipboard(publicUrl);
  console.log('');
  console.log('====================================================================');
  console.log('   ¡TU PÁGINA "ARTE CREATIVO" YA ESTÁ VISIBLE EN TODO EL MUNDO!');
  console.log('====================================================================');
  console.log('');
  console.log('   ENLACE PÚBLICO (compártelo en WhatsApp / Facebook / Instagram):');
  console.log(`   >>>  ${publicUrl}  <<<`);
  console.log('   (El enlace se copió automáticamente: solo presiona Ctrl+V para pegar)');
  console.log('');
  console.log(`   Vista en esta PC:       http://localhost:${port}`);
  console.log(`   Panel Administrador:    http://localhost:${port}/admin`);
  console.log(`   Catálogo PDF:           http://localhost:${port}/catalogo`);
  if (localIp) {
    console.log(`   Vista en tu Wi-Fi:      http://${localIp}:${port}`);
  }
  console.log('');
  console.log('   IMPORTANTE:');
  console.log('   • Mientras esta ventana siga abierta, cualquiera podrá ver tu web.');
  console.log('   • Cuando cierres esta ventana o apagues tu PC, la web se apaga.');
  console.log('====================================================================');
  console.log('');
}

async function main() {
  const { server, port, localIp } = await startServer();

  console.log('');
  console.log('--------------------------------------------------------------------');
  console.log('   ARTE CREATIVO — Iniciando servidor modular y enlace público...');
  console.log(`   Servidor local listo en http://localhost:${port}`);
  console.log('   Conectando túnel seguro HTTPS (espera 3-5 segundos)...');
  console.log('--------------------------------------------------------------------');

  let tunnelProc = null;
  let urlShown = false;

  const cleanup = () => {
    if (tunnelProc && !tunnelProc.killed) {
      try { tunnelProc.kill(); } catch {}
    }
    try { server.close(); } catch {}
    process.exit(0);
  };

  process.on('SIGINT', cleanup);
  process.on('SIGTERM', cleanup);

  const handleOutput = (chunk) => {
    const text = chunk.toString();
    if (!urlShown) {
      const cfMatch = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      const lhrMatch = text.match(/https:\/\/[a-z0-9-]+\.lhr\.life/i);
      const found = (cfMatch && cfMatch[0]) || (lhrMatch && lhrMatch[0]);
      if (found) {
        urlShown = true;
        printPublicBanner(found, port, localIp);
      }
    }
  };

  if (fs.existsSync(LOCAL_CLOUDFLARED)) {
    tunnelProc = spawn(
      LOCAL_CLOUDFLARED,
      ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
  } else {
    console.log('   (Usando túnel SSH integrado de Windows...)');
    tunnelProc = spawn(
      'ssh',
      [
        '-o', 'StrictHostKeyChecking=accept-new',
        '-o', 'ServerAliveInterval=30',
        '-R', `80:127.0.0.1:${port}`,
        'nokey@localhost.run',
      ],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    );
  }

  tunnelProc.stdout.on('data', handleOutput);
  tunnelProc.stderr.on('data', handleOutput);

  tunnelProc.on('error', (err) => {
    console.error('\nNo se pudo iniciar el túnel público:', err.message);
    console.log(`Tu página sigue funcionando localmente en http://localhost:${port}`);
  });

  tunnelProc.on('exit', (code) => {
    if (!urlShown) {
      console.log(`\nEl túnel se cerró (código ${code}). Verifica tu conexión a internet.`);
    } else {
      console.log('\nEl túnel público se ha cerrado.');
    }
    try { server.close(); } catch {}
  });
}

main().catch((err) => {
  console.error('Error iniciando Arte Creativo:', err.message);
  process.exit(1);
});
