const fs = require('fs');
const path = require('path');
const https = require('https');

const baseUrl = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/';
const modelsDir = path.join(__dirname, 'public', 'models');

if (!fs.existsSync(modelsDir)){
    fs.mkdirSync(modelsDir, { recursive: true });
}

const downloadFile = (url, dest) => {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (response) => {
      response.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', (err) => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
};

const models = [
  'tiny_face_detector',
  'face_landmark_68',
  'face_recognition'
];

async function downloadModels() {
  for (const model of models) {
    const manifestName = `${model}_model-weights_manifest.json`;
    const manifestUrl = `${baseUrl}${manifestName}`;
    const manifestDest = path.join(modelsDir, manifestName);
    
    console.log(`Downloading ${manifestName}...`);
    await downloadFile(manifestUrl, manifestDest);
    
    // Parse manifest to get shards
    const manifestContent = fs.readFileSync(manifestDest, 'utf8');
    const manifest = JSON.parse(manifestContent);
    
    for (const group of manifest) {
      for (const shard of group.paths) {
        const shardUrl = `${baseUrl}${shard}`;
        const shardDest = path.join(modelsDir, shard);
        console.log(`Downloading ${shard}...`);
        await downloadFile(shardUrl, shardDest);
      }
    }
  }
  console.log('All models downloaded successfully!');
}

downloadModels().catch(console.error);
