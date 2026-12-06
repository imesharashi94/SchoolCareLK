// One list for both the direct request form and the guided questionnaire.
const SchoolCareTopics = (() => {
  const keys=['hair_scalp','skin','pain_discomfort','illness','other','unsure'];
  const aliases={lice:'hair_scalp',rash:'skin'}; // Read existing records without offering the retired options.
  const text=[
    ['hair_scalp','Hair and scalp concerns','හිසකෙස් හා හිස්කබල සම්බන්ධ ගැටලු','முடி மற்றும் தலையோடு தொடர்பான பிரச்சினைகள்'],
    ['skin','Skin concerns','සමේ ගැටලු','தோல் பிரச்சினைகள்'],
    ['pain_discomfort','Body pain or discomfort','ශරීරයේ වේදනාවක් හෝ අපහසුතාවක්','உடலில் வலி அல்லது அசௌகரியம்'],
    ['illness','Feeling unwell','අසනීප තත්ත්වයක්','உடல்நிலை சரியின்மை'],
    ['other','Another health concern','වෙනත් සෞඛ්‍ය ගැටලුවක්','வேறு உடல்நலப் பிரச்சினை'],
    ['unsure','I am not sure how to describe it','මට නිශ්චිතව පැවසිය නොහැක','என்னால் தெளிவாகக் கூற முடியவில்லை']
  ];
  text.forEach(([key,en,si,ta])=>{translations.en['topic_'+key]=en;translations.si['topic_'+key]=si;translations.ta['topic_'+key]=ta;});
  const first={
    en:['What is bothering you about your hair or scalp?','What changes have you noticed on your skin?','Where do you feel pain or discomfort?','How are you feeling unwell?','What would you like help with?','Tell us what you can. It is okay to leave this blank.'],
    si:['ඔයාගේ හිසකෙස් හෝ හිස්කබලේ තියෙන ගැටලුව මොකක්ද?','ඔයාගේ සමේ දැක්ක වෙනස්කම් මොනවාද?','ඔයාට වේදනාව හෝ අපහසුතාව දැනෙන්නේ කොහෙද?','ඔයාට දැනෙන අසනීප තත්ත්වය මොකක්ද?','ඔයාට උදව් අවශ්‍ය මොන දේටද?','ඔයාට පුළුවන් විදිහට කියන්න. හිස්ව තැබුවත් කමක් නැහැ.'],
    ta:['உங்கள் முடி அல்லது தலையோட்டில் என்ன பிரச்சினை உள்ளது?','உங்கள் தோலில் என்ன மாற்றங்களைக் கவனித்தீர்கள்?','உடலில் எங்கு வலி அல்லது அசௌகரியம் உள்ளது?','உடல்நிலை எப்படி சரியில்லை?','உங்களுக்கு எதில் உதவி வேண்டும்?','உங்களால் முடிந்ததைச் சொல்லுங்கள். காலியாக விட்டாலும் பரவாயில்லை.']
  };
  const common={
    en:['When did you first notice this?','Is there anything else you would like to tell us?','Let’s describe your concern with a few simple questions. You can leave an answer blank.'],
    si:['මේක මුලින්ම දැනුණේ කවදාද?','තවත් අපට කියන්න ඕන දෙයක් තියෙනවාද?','සරල ප්‍රශ්න කිහිපයකින් ඔයාගේ ගැටලුව ගැන කියමු. උත්තරයක් හිස්ව තබන්නත් පුළුවන්.'],
    ta:['இதை முதலில் எப்போது கவனித்தீர்கள்?','எங்களிடம் வேறு ஏதாவது சொல்ல விரும்புகிறீர்களா?','சில எளிய கேள்விகளுடன் உங்கள் பிரச்சினையை விவரிக்கலாம். பதிலை காலியாகவும் விடலாம்.']
  };
  for(const language of ['si','en','ta']){
    translations[language].chooseTopic=({si:'සෞඛ්‍ය ගැටලුව තෝරන්න',en:'Choose a health concern',ta:'உடல்நலப் பிரச்சினையைத் தேர்ந்தெடுங்கள்'})[language];
    translations[language].categorySub=({si:'පහත ලැයිස්තුවෙන් ඔයාට ගැළපෙන එක තෝරන්න.',en:'Choose the option that best describes your concern.',ta:'உங்கள் பிரச்சினைக்கு ஏற்ற விருப்பத்தைத் தேர்ந்தெடுங்கள்.'})[language];
    keys.forEach((key,index)=>{
      translations[language].catQs[key]=[first[language][index],common[language][0],common[language][1]];
      translations[language].categoryIntro[key]=common[language][2];
    });
  }
  const normalize=key=>aliases[key]||key;
  const label=key=>keys.includes(normalize(key))?t('topic_'+normalize(key)):t('topic_other');
  return {keys,normalize,label};
})();
