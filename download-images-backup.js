const fs = require('fs');
const path = require('path');

const products = [
 ['rice','raw rice grains'],
 ['wheat','wheat grains'],
 ['atta','wheat flour'],
 ['maida','white refined wheat flour'],
 ['suji','semolina sooji'],
 ['besan','chickpea gram flour'],
 ['poha','flattened rice flakes'],
 ['murmura','puffed rice'],
 ['dalia','broken wheat dalia'],
 ['chana','whole chickpeas'],
 ['arhar','toor pigeon pea lentils'],
 ['moong','yellow moong dal'],
 ['masoor','red lentils masoor dal'],
 ['urad','black urad lentils'],
 ['chana_dal','split bengal gram chana dal'],
 ['rajma','red kidney beans'],
 ['kabuli_chana','white kabuli chickpeas'],
 ['lobia','black eyed peas beans'],
 ['almonds','raw almonds nuts'],
 ['raisins','dried raisins'],
 ['walnuts','walnut kernels'],
 ['pistachios','shelled pistachio nuts'],
 ['dates','dried dates fruit'],
 ['peanuts','raw peanuts'],
 ['makhana','fox nuts makhana'],
 ['sattu','roasted gram flour sattu'],
 ['sabudana','tapioca sago pearls'],
 ['vermicelli','dry vermicelli noodles'],
 ['coconut','dried coconut slices'],
 ['turmeric','turmeric powder spice'],
 ['chilli','red chilli powder'],
 ['coriander','coriander seeds spice'],
 ['cumin','cumin seeds jeera'],
 ['garam_masala','indian garam masala spice'],
 ['black_pepper','black peppercorns'],
 ['mustard_oil','mustard oil in glass bottle'],
 ['refined_oil','refined cooking oil bottle'],
 ['ghee','pure clarified butter ghee'],
 ['sugar','white sugar crystals'],
 ['jaggery','jaggery blocks gur'],
 ['salt','white sea salt crystals']
];

(async () => {
 const dir = path.join(__dirname,'public/images');
 fs.mkdirSync(dir,{recursive:true});
 const credits = [];
 const used = new Set();

 for (const [id, query] of products) {
   if (id === 'cashews') continue;
   try {
     const api = new URL('https://api.openverse.org/v1/images/');
     api.searchParams.set('q',query);
     api.searchParams.set('page_size','5');
     api.searchParams.set('license','cc0,by,by-sa');
     const response = await fetch(api);
     if (!response.ok) throw new Error('API HTTP '+response.status);
     const data = await response.json();
     const item = (data.results || []).find(x =>
       ['cc0','by','by-sa'].includes(x.license) &&
       x.url && !used.has(x.url)
     );
     if (!item) {
       console.log('NOT FOUND:',id);
       continue;
     }
     const img = await fetch(item.url);
     if (!img.ok) throw new Error('Image HTTP '+img.status);
     const bytes = Buffer.from(await img.arrayBuffer());
     if (bytes.length < 5000) throw new Error('Image too small');
     const ext = item.url.match(/\.(jpe?g|png|webp)(?:\?|$)/i);
     const filename = id + (ext ? '.'+ext[1].toLowerCase().replace('jpeg','jpg') : '.jpg');
     fs.writeFileSync(path.join(dir,filename),bytes);
     used.add(item.url);
     credits.push({
       file:filename,title:item.title,creator:item.creator,
       license:item.license,version:item.license_version,
       source:item.foreign_landing_url
     });
     console.log('DOWNLOADED:',filename);
   } catch(e) {
     console.log('FAILED:',id,e.message);
   }
   await new Promise(r=>setTimeout(r,350));
 }
 fs.writeFileSync(path.join(dir,'image-credits.json'),JSON.stringify(credits,null,2));
 console.log('\nFinished. Downloaded:',credits.length,'of',products.length-1);
 console.log('Credits saved in public/images/image-credits.json');
})();
