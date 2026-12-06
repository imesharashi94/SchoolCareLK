// Student-only copy, using the existing translation mechanism.
const studentText = [
  ['kidHello','Hello, {name}!','ආයුබෝවන්, {name}!','வணக்கம், {name}!'],
  ['kidSpace','YOUR LITTLE HEALTH CORNER','ඔයාගේ පුංචි සෞඛ්‍ය පිටුව','உங்கள் சிறிய நலப் பக்கம்'],
  ['kidHero','A little chat. A helping hand.','පුංචි කතාබහක්. උදව්වට අතක්.','ஒரு சிறிய உரையாடல். ஒரு உதவிக்கரம்.'],
  ['kidIntro','Hi! I’m your SchoolCare guide. Listen to a question, tap your answer, and go at your own pace.','ආයුබෝවන්! මම ඔයාගේ SchoolCare යාළුවා. ප්‍රශ්නය අහලා, උත්තරයක් තෝරලා, ඔයාට පහසු විදිහට ඉදිරියට යමු.','வணக்கம்! நான் உங்கள் SchoolCare வழிகாட்டி. கேள்வியைக் கேட்டு, பதிலைத் தொட்டு, உங்கள் வேகத்தில் செல்லலாம்.'],
  ['kidStart','Let’s talk','අපි කතා කරමු','பேசலாம்'],
  ['kidHear','Hear a hello','ආයුබෝවන් අහන්න','வணக்கத்தைக் கேளுங்கள்'],
  ['kidSteps','Listen · Tap · Review & send','අහමු · තෝරමු · බලලා යවමු','கேளுங்கள் · தொடுங்கள் · பார்த்து அனுப்புங்கள்'],
  ['kidMood','How are you feeling today?','අද ඔයාට කොහොමද දැනෙන්නේ?','இன்று நீங்கள் எப்படி உணர்கிறீர்கள்?'],
  ['kidMoodHint','Pick a face to start our chat.','කතාබහ පටන් ගන්න මුහුණක් තෝරන්න.','உரையாடலைத் தொடங்க ஒரு முகத்தைத் தேர்ந்தெடுங்கள்.'],
  ['kidChoose','What would you like to do?','ඔයාට මොකක්ද කරන්න ඕන?','நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்?'],
  ['kidBody','My body','මගේ ශරීරය','என் உடல்'],
  ['kidBodyHint','Tell us what’s bothering you.','ඔයාගේ සෞඛ්‍ය ගැටලුව කියන්න.','உங்கள் உடல்நலப் பிரச்சினையைச் சொல்லுங்கள்.'],
  ['kidFeelings','My feelings','මගේ හැඟීම්','என் உணர்வுகள்'],
  ['kidFeelingsHint','Ask for someone to talk to.','කතා කරන්න කෙනෙක් ඉල්ලන්න.','பேசுவதற்கு ஒருவரைக் கேளுங்கள்.'],
  ['kidSafety','Feeling safe','ආරක්ෂාව','பாதுகாப்பு'],
  ['kidSafetyHint','Ask an adult for help.','වැඩිහිටියෙකුගෙන් උදව් ඉල්ලන්න.','ஒரு பெரியவரிடம் உதவி கேளுங்கள்.'],
  ['kidRequestsHint','See your requests and replies.','ඔයාගේ ඉල්ලීම් සහ පිළිතුරු බලන්න.','உங்கள் கோரிக்கைகளையும் பதில்களையும் பாருங்கள்.'],
  ['kidLearnHint','Explore your school’s health library.','පාසලේ සෞඛ්‍ය දැනුම බලන්න.','பாடசாலையின் நல நூலகத்தைப் பாருங்கள்.'],
  ['kidTapHint','Tap an answer. You can change it before sending.','උත්තරයක් තෝරන්න. යවන්න කලින් වෙනස් කරන්න පුළුවන්.','ஒரு பதிலைத் தொடுங்கள். அனுப்பும் முன் மாற்றலாம்.'],
  ['kidBack','Back','ආපසු','பின்செல்'],
  ['kidStep','Question {current} of {total}','ප්‍රශ්න {total}න් {current}','கேள்வி {current} / {total}'],
  ['kidOptional','You can type more, or leave this blank.','තව ලියන්න පුළුවන්. නැත්නම් හිස්ව තබන්න.','மேலும் எழுதலாம் அல்லது காலியாக விடலாம்.'],
  ['kidReview','Let’s check your answers','ඔයාගේ උත්තර බලමු','உங்கள் பதில்களைப் பார்ப்போம்'],
  ['kidReviewHint','Nothing has been sent yet. Check your answers, then send them to ask for help.','තවම කිසිවක් යවා නැහැ. උත්තර බලලා උදව් ඉල්ලන්න යවන්න.','இன்னும் எதுவும் அனுப்பப்படவில்லை. பதில்களைப் பார்த்து, உதவி கேட்க அனுப்புங்கள்.'],
  ['kidSend','Send my request','මගේ ඉල්ලීම යවන්න','என் கோரிக்கையை அனுப்பு'],
  ['kidChange','Change','වෙනස් කරන්න','மாற்று'],
  ['kidNoProblem','Thanks for checking in! You can come back whenever you want help. There is nothing to send today.','කතා කළාට ස්තූතියි! උදව් ඕන වෙලාවක ආයෙත් එන්න. අද යවන්න ඉල්ලීමක් නැහැ.','வந்ததற்கு நன்றி! உதவி தேவைப்படும்போது மீண்டும் வரலாம். இன்று அனுப்ப கோரிக்கை இல்லை.'],
  ['kidNoAnswer','Not answered','උත්තර දී නැහැ','பதிலளிக்கவில்லை'],
  ['kidYes','Yes','ඔව්','ஆம்'],
  ['kidNo','No','නැහැ','இல்லை'],
  ['kidNotSure','Not sure','දන්නේ නැහැ','தெரியவில்லை'],
  ['kidToday','Today','අද','இன்று'],
  ['kidDays','A few days','දවස් කිහිපයක්','சில நாட்கள்'],
  ['kidWeek','More than a week','සතියකට වැඩියි','ஒரு வாரத்திற்கும் மேல்'],
  ['kidVoiceOn','Sound on','හඬ සක්‍රියයි','ஒலி இயங்குகிறது'],
  ['kidVoiceOff','Sound off','හඬ අක්‍රියයි','ஒலி அணைக்கப்பட்டது'],
  ['kidListen','Listen again','ආයෙත් අහන්න','மீண்டும் கேளுங்கள்'],
  ['kidVoiceLoading','Getting the voice ready…','හඬ සූදානම් කරනවා…','ஒலி தயாராகிறது…'],
  ['kidVoiceBlocked','Tap Listen again to hear the question.','ප්‍රශ්නය අහන්න “ආයෙත් අහන්න” ඔබන්න.','கேள்வியைக் கேட்க “மீண்டும் கேளுங்கள்” என்பதைத் தொடுங்கள்.'],
  ['kidGuide','SchoolCare guide','SchoolCare යාළුවා','SchoolCare வழிகாட்டி'],
  ['kidTopics','Choose a health topic','සෞඛ්‍ය ගැටලුව තෝරන්න','ஒரு நலத் தலைப்பைத் தேர்ந்தெடு'],
  ['kidHome','Back to my home','මගේ මුල් පිටුවට','என் முகப்புக்குத் திரும்பு'],
  ['kidSent','Your request is saved','ඔයාගේ ඉල්ලීම සුරැකුණා','உங்கள் கோரிக்கை சேமிக்கப்பட்டது'],
  ['kidSaving','Sending your request…','ඔයාගේ ඉල්ලීම යවනවා…','உங்கள் கோரிக்கை அனுப்பப்படுகிறது…']
];
studentText.forEach(([key,en,si,ta])=>{
  Object.assign(translations.en,{[key]:en});Object.assign(translations.si,{[key]:si});Object.assign(translations.ta,{[key]:ta});
});
['si','en','ta'].forEach(l=>{
  translations[l].replay=translations[l].kidListen;
  translations[l].sutin=translations[l].kidGuide;
  translations[l].welcomeTalk=translations[l].kidIntro;
  translations[l].goToCardsShort=translations[l].kidTopics;
});
