import express from 'express';
import ytdlp from 'yt-dlp-exec';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const app = express();

app.get('/audio', async (req, res) => {
  try {
    const url = req.query.url;
    if (!url || typeof url !== 'string') {
      return res.status(400).send('Missing url');
    }

    const outPath = path.join(os.tmpdir(), `dload-${Date.now()}.%(ext)s`);
    await ytdlp(url, { output: outPath, extractAudio: true, audioFormat: 'mp3', audioQuality: '0' });

    const dir = os.tmpdir();
    const prefix = path.basename(outPath).split('.%(ext)s')[0];
    const files = await fs.promises.readdir(dir);
    const match = files.find(f => f.startsWith(path.basename(prefix)));
    const finalPath = match ? path.join(dir, match) : null;
    if (!finalPath || !fs.existsSync(finalPath)) {
      return res.status(500).send('Could not locate downloaded file');
    }

    res.setHeader('Content-Type', 'audio/mpeg');
    const stream = fs.createReadStream(finalPath);
    stream.on('close', () => {
      fs.existsSync(finalPath) && fs.unlinkSync(finalPath);
    });
    stream.pipe(res);
  } catch (e) {
    console.error(e);
    res.status(500).send(e.message || 'Download failed');
  }
});

const port = process.env.PORT || 8080;
app.listen(port, () => console.log('downloader-service listening on ' + port));
