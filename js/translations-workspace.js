// Extend the student's existing dictionaries and t()/setLang() mechanism.
const workspaceText = [
  ['errorProfileAccess',
   'We could not access your account profile. Please contact your school administrator.',
   'ඔබේ ගිණුමේ තොරතුරු වෙත ප්‍රවේශ වීමට නොහැකි වුණා. කරුණාකර පාසල් පරිපාලක අමතන්න.',
   'உங்கள் கணக்கு விவரங்களை அணுக முடியவில்லை. உங்கள் பாடசாலை நிர்வாகியைத் தொடர்புகொள்ளவும்.'],
  ['wellbeingApprovalHelp',
   'Authorise this health officer to receive emotional-wellbeing requests. Saving an active approved officer enables student requests and automatically assigns the first available recipient. You can change the recipient under Receiving officers.',
   'මානසික යහපැවැත්ම පිළිබඳ ඉල්ලීම් ලබා ගැනීමට මෙම සෞඛ්‍ය නිලධාරියාට අවසර දෙන්න. අනුමත සක්‍රිය නිලධාරියෙකු සුරැකූ විට ශිෂ්‍ය ඉල්ලීම් සක්‍රිය වන අතර පළමු සුදුසු නිලධාරියා ස්වයංක්‍රීයව පැවරේ. ඉල්ලීම් ලබන නිලධාරීන් පිටුවෙන් එය වෙනස් කළ හැකිය.',
   'உணர்ச்சி நலக் கோரிக்கைகளைப் பெற இந்த சுகாதார அதிகாரிக்கு அனுமதி அளிக்கவும். செயலில் உள்ள அங்கீகரிக்கப்பட்ட அதிகாரியைச் சேமித்ததும் மாணவர் கோரிக்கைகள் இயக்கப்பட்டு முதல் தகுதியான அதிகாரி தானாக ஒதுக்கப்படுவார். கோரிக்கைகளைப் பெறும் அதிகாரிகள் பக்கத்தில் அவரை மாற்றலாம்.'],
  ['wellbeingUnavailable',
   'A wellbeing support officer is not available yet. Ask your school administrator to approve and assign an officer. You can also speak to a trusted adult.',
   'මානසික යහපැවැත්ම සඳහා සහාය දෙන නිලධාරියෙකු තවම සූදානම් නැහැ. නිලධාරියෙකු අනුමත කර පැවරීමට පාසල් පරිපාලකගෙන් ඉල්ලන්න. විශ්වාසවන්ත වැඩිහිටියෙකු සමඟත් කතා කරන්න පුළුවන්.',
   'நல உதவி அதிகாரி இன்னும் கிடைக்கவில்லை. அதிகாரியை அங்கீகரித்து ஒதுக்கும்படி பாடசாலை நிர்வாகியிடம் கேளுங்கள். நம்பகமான பெரியவரிடமும் பேசலாம்.'],
  [
    "errorRateRetry",
    "Too many registration attempts. Try again in about {minutes} minute(s).",
    "ලියාපදිංචි උත්සාහ ගණන වැඩියි. විනාඩි {minutes}කින් පමණ නැවත උත්සාහ කරන්න.",
    "அதிக பதிவு முயற்சிகள். சுமார் {minutes} நிமிடங்களில் மீண்டும் முயற்சிக்கவும்."
  ],
  [
    "registrationPrivacy",
    "Your school manages this account. Provide only the contact details needed to help you.",
    "මෙම ගිණුම ඔබේ පාසල කළමනාකරණය කරයි. ඔබට සහාය දීමට අවශ්‍ය සම්බන්ධතා තොරතුරු පමණක් ලබා දෙන්න.",
    "இந்த கணக்கை உங்கள் பாடசாலை நிர்வகிக்கிறது. உங்களுக்கு உதவத் தேவையான தொடர்பு விவரங்களை மட்டும் வழங்கவும்."
  ],
  [
    "phoneLabel",
    "Contact phone (optional)",
    "දුරකථන අංකය (අත්‍යවශ්‍ය නැත)",
    "தொடர்பு தொலைபேசி (விருப்பம்)"
  ],
  [
    "gramaLabel",
    "Grama Niladhari division (optional)",
    "ග්‍රාම නිලධාරී වසම (අත්‍යවශ්‍ය නැත)",
    "கிராம அலுவலர் பிரிவு (விருப்பம்)"
  ],
  [
    "voiceSpeaking",
    "Speaking 🔊",
    "කතා කරමින් සිටී 🔊",
    "பேசுகிறது 🔊"
  ],
  [
    "voiceReady",
    "Ready",
    "සූදානම්",
    "தயார்"
  ],
  [
    "audit_workflow_update",
    "Support workflow approval updated",
    "සහාය සේවාවේ අනුමැතිය යාවත්කාලීන කළා",
    "உதவி சேவை அங்கீகாரம் புதுப்பிக்கப்பட்டது"
  ],
  [
    "audit_admin_bootstrap",
    "First administrator verified",
    "පළමු පරිපාලක තහවුරු කළා",
    "முதல் நிர்வாகி உறுதிப்படுத்தப்பட்டார்"
  ],
  [
    "confirmPermissions",
    "Save these account details and permissions?",
    "මෙම ගිණුම් තොරතුරු සහ අවසර සුරකින්නද?",
    "இந்த கணக்கு விவரங்களையும் அனுமதிகளையும் சேமிக்கவா?"
  ],
  [
    "home",
    "Home",
    "මුල් පිටුව",
    "முகப்பு"
  ],
  [
    "schoolWellbeing",
    "School health and wellbeing",
    "පාසල් සෞඛ්‍ය හා යහපැවැත්ම",
    "பாடசாலை சுகாதாரமும் நலனும்"
  ],
  [
    "studentWelcome",
    "Welcome to your health space",
    "ඔබේ සෞඛ්‍ය සහාය පිටුවට සාදරයෙන් පිළිගනිමු",
    "உங்கள் நல உதவிப் பக்கத்திற்கு வரவேற்கிறோம்"
  ],
  [
    "studentCare",
    "Your health and wellbeing matter. Choose the support you need.",
    "ඔබේ සෞඛ්‍යය සහ යහපැවැත්ම අපට වැදගත්. ඔබට අවශ්‍ය සහාය තෝරන්න.",
    "உங்கள் உடல்நலமும் நலனும் முக்கியம். தேவையான உதவியைத் தேர்ந்தெடுக்கவும்."
  ],
  [
    "physicalChoice",
    "I have a health concern",
    "මට සෞඛ්‍ය ගැටලුවක් තිබේ.",
    "எனக்கு உடல்நலப் பிரச்சினை உள்ளது."
  ],
  [
    "emotionalChoice",
    "I would like someone to talk to",
    "මට කෙනෙකු සමඟ කතා කිරීමට අවශ්‍යයි.",
    "நான் ஒருவருடன் பேச விரும்புகிறேன்."
  ],
  [
    "safeguardingChoice",
    "I do not feel safe",
    "මට ආරක්ෂිත බවක් දැනෙන්නේ නැත.",
    "நான் பாதுகாப்பாக உணரவில்லை."
  ],
  [
    "physicalHint",
    "Tell us about a physical health concern.",
    "ඔබට ඇති ශාරීරික සෞඛ්‍ය ගැටලුවක් ගැන දන්වන්න.",
    "உங்கள் உடல்நலப் பிரச்சினையைத் தெரிவிக்கவும்."
  ],
  [
    "emotionalHint",
    "Ask for a private conversation.",
    "පෞද්ගලිකව කතා කිරීමට සහාය ඉල්ලන්න.",
    "தனிப்பட்ட உரையாடலுக்கு உதவி கோரவும்."
  ],
  [
    "safetyHint",
    "Ask for help with your safety.",
    "ඔබේ ආරක්ෂාව සඳහා සහාය ඉල්ලන්න.",
    "உங்கள் பாதுகாப்புக்காக உதவி கோரவும்."
  ],
  [
    "notEmergency",
    "Online requests do not guarantee an immediate response. If you need immediate help, contact a trusted adult or local emergency services.",
    "මාර්ගගත ඉල්ලීමකට වහාම පිළිතුරක් ලැබෙන බව සහතික කළ නොහැක. හදිසි සහාය අවශ්‍ය නම් විශ්වාසවන්ත වැඩිහිටියෙකු හෝ ප්‍රදේශයේ හදිසි සේවාවක් අමතන්න.",
    "இணையக் கோரிக்கைக்கு உடனடி பதில் உறுதி செய்யப்படாது. உடனடி உதவிக்கு நம்பகமான பெரியவர் அல்லது உள்ளூர் அவசர சேவையை அணுகவும்."
  ],
  [
    "safeguardingHelp",
    "You do not need to provide evidence or a detailed explanation. If someone makes you unsafe, choose a trusted adult who is not involved. This form is not an emergency response service.",
    "සාක්ෂි හෝ සවිස්තර පැහැදිලි කිරීමක් අවශ්‍ය නැහැ. ඔබට අනාරක්ෂිත බවක් ඇති කරන පුද්ගලයා සම්බන්ධ නොවන විශ්වාසවන්ත වැඩිහිටියෙකුගෙන් සහාය ඉල්ලන්න. මෙය හදිසි ප්‍රතිචාර සේවාවක් නොවේ.",
    "ஆதாரமோ விரிவான விளக்கமோ தேவையில்லை. சம்பந்தப்படாத நம்பகமான பெரியவரிடம் உதவி கேட்கவும். இது அவசர உதவி சேவை அல்ல."
  ],
  [
    "emotionalSupport",
    "You can request a private conversation without explaining what happened. An authorised person will review your request.",
    "සිදු වූ දේ විස්තර නොකර පෞද්ගලිකව කතා කිරීමට ඉල්ලීමක් කළ හැකියි. බලයලත් නිලධාරියෙකු ඔබේ ඉල්ලීම සලකා බලයි.",
    "நடந்ததை விவரிக்காமல் தனிப்பட்ட உரையாடலைக் கோரலாம். அங்கீகரிக்கப்பட்ட ஒருவர் கோரிக்கையைப் பார்ப்பார்."
  ],
  [
    "privateHint",
    "Share only what you feel comfortable sharing.",
    "ඔබට පහසු තොරතුරු පමණක් ලබා දෙන්න.",
    "நீங்கள் பகிர விரும்பும் தகவலை மட்டும் வழங்கவும்."
  ],
  [
    "minimalDetails",
    "A short description is optional. Do not include photos or unnecessary personal details.",
    "කෙටි විස්තරයක් අත්‍යවශ්‍ය නැහැ. ඡායාරූප හෝ අනවශ්‍ය පෞද්ගලික තොරතුරු ඇතුළත් නොකරන්න.",
    "சிறு விளக்கம் கட்டாயமில்லை. படங்களையோ தேவையற்ற தனிப்பட்ட தகவலையோ சேர்க்க வேண்டாம்."
  ],
  [
    "workflowPending",
    "This support service is awaiting approval. Please contact a trusted adult for help.",
    "මෙම සහාය සේවාව සඳහා අනුමැතිය තවම ලැබී නැහැ. සහාය සඳහා විශ්වාසවන්ත වැඩිහිටියෙකු අමතන්න.",
    "இந்த உதவி சேவை அங்கீகாரத்திற்காகக் காத்திருக்கிறது. உதவிக்கு நம்பகமான பெரியவரை அணுகவும்."
  ],
  [
    "chatSafety",
    "This guided conversation is not a diagnosis, counselling or emergency service. Ask a qualified person for healthcare advice.",
    "මෙම මඟපෙන්වන කතාබහ රෝග විනිශ්චය, උපදේශන හෝ හදිසි සේවාවක් නොවේ. සෞඛ්‍ය උපදෙස් සඳහා සුදුසුකම් ලත් අයෙකු අමතන්න.",
    "இந்த வழிகாட்டும் உரையாடல் நோயறிதல், ஆலோசனை அல்லது அவசர சேவை அல்ல. தகுதியான நிபுணரை அணுகவும்."
  ],
  [
    "voiceUnavailable",
    "Audio is unavailable. You can read and answer the question on screen.",
    "හඬ පහසුකම දැන් නොමැත. තිරයේ ප්‍රශ්නය කියවා පිළිතුරු දෙන්න.",
    "ஒலி வசதி இல்லை. திரையிலுள்ள கேள்வியைப் படித்துப் பதிலளிக்கலாம்."
  ],
  [
    "myRequests",
    "My requests",
    "මගේ ඉල්ලීම්",
    "எனது கோரிக்கைகள்"
  ],
  [
    "myProfile",
    "My profile",
    "මගේ තොරතුරු",
    "எனது விவரம்"
  ],
  [
    "chatbot",
    "Health conversation",
    "සෞඛ්‍ය කතාබහ",
    "சுகாதார உரையாடல்"
  ],
  [
    "education",
    "Health education",
    "සෞඛ්‍ය දැනුම",
    "சுகாதாரக் கல்வி"
  ],
  [
    "logout",
    "Log out",
    "පිටවන්න",
    "வெளியேறு"
  ],
  [
    "notifications",
    "Notifications",
    "දැනුම්දීම්",
    "அறிவிப்புகள்"
  ],
  [
    "type_physical",
    "Physical health",
    "ශාරීරික සෞඛ්‍යය",
    "உடல் நலம்"
  ],
  [
    "type_emotional",
    "Emotional wellbeing",
    "මානසික යහපැවැත්ම",
    "உளநலம்"
  ],
  [
    "type_safeguarding",
    "Safety and protection",
    "ආරක්ෂාව හා රැකවරණය",
    "பாதுகாப்பும் பராமரிப்பும்"
  ],
  [
    "role_student",
    "Student",
    "ශිෂ්‍ය",
    "மாணவர்"
  ],
  [
    "role_moh",
    "Medical Officer of Health",
    "සෞඛ්‍ය වෛද්‍ය නිලධාරී",
    "சுகாதார மருத்துவ அதிகாரி"
  ],
  [
    "role_phm",
    "Public Health Midwife",
    "පවුල් සෞඛ්‍ය සේවා නිලධාරිනී",
    "பொது சுகாதார மருத்துவ மாது"
  ],
  [
    "role_phi",
    "Public Health Inspector",
    "මහජන සෞඛ්‍ය පරීක්ෂක",
    "பொது சுகாதார பரிசோதகர்"
  ],
  [
    "role_cpo",
    "Child Protection Officer",
    "ළමා ආරක්ෂණ නිලධාරී",
    "சிறுவர் பாதுகாப்பு அதிகாரி"
  ],
  [
    "role_admin",
    "Administrator",
    "පරිපාලක",
    "நிர்வாகி"
  ],
  [
    "role_pending",
    "Awaiting profile approval",
    "ගිණුම් අනුමැතිය බලාපොරොත්තුවෙන්",
    "விவர அங்கீகாரம் நிலுவையில்"
  ],
  [
    "status_submitted",
    "Submitted",
    "යොමු කරන ලදී",
    "சமர்ப்பிக்கப்பட்டது"
  ],
  [
    "status_assigned",
    "Assigned",
    "නිලධාරියෙකුට පවරා ඇත",
    "ஒதுக்கப்பட்டது"
  ],
  [
    "status_under_review",
    "Under review",
    "පරීක්ෂා කරමින්",
    "பரிசீலனையில்"
  ],
  [
    "status_follow_up",
    "Follow-up required",
    "පසු විපරමක් අවශ්‍යයි",
    "தொடர் கவனிப்பு தேவை"
  ],
  [
    "status_completed",
    "Completed",
    "අවසන්",
    "நிறைவடைந்தது"
  ],
  [
    "registerAction",
    "Register and continue",
    "ලියාපදිංචි වී ඉදිරියට යන්න",
    "பதிவு செய்து தொடரவும்"
  ],
  [
    "loginAction",
    "Log in",
    "පිවිසෙන්න",
    "உள்நுழைக"
  ],
  [
    "registerTab",
    "Student registration",
    "ශිෂ්‍ය ලියාපදිංචිය",
    "மாணவர் பதிவு"
  ],
  [
    "loginTab",
    "Log in",
    "පිවිසෙන්න",
    "உள்நுழைக"
  ],
  [
    "emailOptional",
    "Email (optional)",
    "විද්‍යුත් තැපෑල (අත්‍යවශ්‍ය නොවේ)",
    "மின்னஞ்சல் (விருப்பம்)"
  ],
  [
    "registrationHelp",
    "Register with your details. After administrator approval, you can send requests. Log in with your email if provided; otherwise use your admission number.",
    "ඔබේ තොරතුරු සමඟ ලියාපදිංචි වන්න. පරිපාලක අනුමැතියෙන් පසු ඉල්ලීම් යැවිය හැකිය. ඇතුළු වීමට ලබා දුන් ඊමේල් ලිපිනය හෝ ඇතුළත් වීමේ අංකය භාවිත කරන්න.",
    "உங்கள் விவரங்களுடன் பதிவு செய்யுங்கள். நிர்வாகி ஒப்புதல் அளித்த பின் கோரிக்கைகளை அனுப்பலாம். வழங்கிய மின்னஞ்சல் அல்லது சேர்க்கை எண்ணைப் பயன்படுத்தி உள்நுழையுங்கள்."
  ],
  [
    "officerApproval",
    "Officer accounts are created or approved by an authorised administrator.",
    "නිලධාරී ගිණුම් බලයලත් පරිපාලකයෙකු විසින් සාදනු හෝ අනුමත කරනු ලැබේ.",
    "அதிகாரி கணக்குகள் அங்கீகரிக்கப்பட்ட நிர்வாகியால் உருவாக்கப்படும் அல்லது அங்கீகரிக்கப்படும்."
  ],
  [
    "passwordReset",
    "Reset password",
    "මුරපදය නැවත සකසන්න",
    "கடவுச்சொல்லை மீளமை"
  ],
  [
    "refresh",
    "Refresh",
    "නැවත පූරණය",
    "புதுப்பி"
  ],
  [
    "retry",
    "Try again",
    "නැවත උත්සාහ කරන්න",
    "மீண்டும் முயற்சி"
  ],
  [
    "save",
    "Save",
    "සුරකින්න",
    "சேமி"
  ],
  [
    "saved",
    "Changes saved.",
    "වෙනස්කම් සුරකින ලදී.",
    "மாற்றங்கள் சேமிக்கப்பட்டன."
  ],
  [
    "saving",
    "Saving your request…",
    "ඔබේ ඉල්ලීම සුරකිමින්…",
    "உங்கள் கோரிக்கை சேமிக்கப்படுகிறது…"
  ],
  [
    "requestSaved",
    "Request received. Reference:",
    "ඉල්ලීම ලැබුණා. යොමු අංකය:",
    "கோரிக்கை பெறப்பட்டது. குறிப்பு எண்:"
  ],
  [
    "loadingData",
    "Loading…",
    "පූරණය වෙමින්…",
    "ஏற்றப்படுகிறது…"
  ],
  [
    "loadFailed",
    "Unable to load this information.",
    "මෙම තොරතුරු පූරණය කළ නොහැක.",
    "இந்த தகவலை ஏற்ற முடியவில்லை."
  ],
  [
    "category",
    "Category",
    "කාණ්ඩය",
    "வகை"
  ],
  [
    "descriptionOptional",
    "Short description (optional)",
    "කෙටි විස්තරය (අත්‍යවශ්‍ය නොවේ)",
    "சிறு விளக்கம் (விருப்பம்)"
  ],
  [
    "submitRequest",
    "Send request",
    "ඉල්ලීම යොමු කරන්න",
    "கோரிக்கையை அனுப்பு"
  ],
  [
    "reference",
    "Reference number",
    "යොමු අංකය",
    "குறிப்பு எண்"
  ],
  [
    "status",
    "Status",
    "තත්ත්වය",
    "நிலை"
  ],
  [
    "updated",
    "Last updated",
    "අවසන් යාවත්කාලීන කිරීම",
    "கடைசியாகப் புதுப்பித்தது"
  ],
  [
    "actions",
    "Actions",
    "ක්‍රියාමාර්ග",
    "செயல்கள்"
  ],
  [
    "view",
    "View",
    "බලන්න",
    "பார்"
  ],
  [
    "edit",
    "Edit",
    "සංස්කරණය",
    "திருத்து"
  ],
  [
    "back",
    "Back",
    "ආපසු",
    "பின்செல்"
  ],
  [
    "next",
    "Next",
    "ඊළඟට",
    "அடுத்து"
  ],
  [
    "previous",
    "Previous",
    "පෙර",
    "முந்தைய"
  ],
  [
    "close",
    "Close",
    "වසන්න",
    "மூடு"
  ],
  [
    "filter",
    "Apply filters",
    "පෙරහන් යොදන්න",
    "வடிகட்டு"
  ],
  [
    "search",
    "Search users",
    "පරිශීලකයන් සොයන්න",
    "பயனர்களைத் தேடு"
  ],
  [
    "searchThisPage",
    "Search references/categories on this page",
    "මෙම පිටුවේ යොමු අංක / කාණ්ඩ සොයන්න",
    "இப்பக்க குறிப்பு எண்கள் / வகைகளைத் தேடு"
  ],
  [
    "name",
    "Name",
    "නම",
    "பெயர்"
  ],
  [
    "email",
    "Email / login identifier",
    "විද්‍යුත් තැපෑල / පිවිසුම් හැඳුනුම",
    "மின்னஞ்சல் / உள்நுழைவு அடையாளம்"
  ],
  [
    "school",
    "School",
    "පාසල",
    "பாடசாலை"
  ],
  [
    "grade",
    "Grade",
    "ශ්‍රේණිය",
    "தரம்"
  ],
  [
    "admission",
    "Admission number",
    "ඇතුළත් වීමේ අංකය",
    "சேர்க்கை எண்"
  ],
  [
    "role",
    "Role",
    "භූමිකාව",
    "பங்கு"
  ],
  [
    "registered",
    "Registered",
    "ලියාපදිංචි දිනය",
    "பதிவு நாள்"
  ],
  [
    "active",
    "Active",
    "සක්‍රිය",
    "செயலில்"
  ],
  [
    "inactive",
    "Inactive",
    "අක්‍රිය",
    "செயலற்றது"
  ],
  [
    "pending",
    "Awaiting approval",
    "අනුමැතිය බලාපොරොත්තුවෙන්",
    "ஒப்புதலுக்காகக் காத்திருக்கிறது"
  ],
  [
    "accountStatus",
    "Account status",
    "ගිණුමේ තත්ත්වය",
    "கணக்கு நிலை"
  ],
  [
    "selectSchool",
    "Select school",
    "පාසල තෝරන්න",
    "பாடசாலையைத் தேர்ந்தெடு"
  ],
  [
    "allSchools",
    "All permitted schools",
    "අවසර ලත් සියලු පාසල්",
    "அனுமதிக்கப்பட்ட அனைத்துப் பாடசாலைகள்"
  ],
  [
    "allRoles",
    "All roles",
    "සියලු භූමිකා",
    "அனைத்துப் பங்குகள்"
  ],
  [
    "allStatuses",
    "All statuses",
    "සියලු තත්ත්ව",
    "அனைத்து நிலைகள்"
  ],
  [
    "profileHelp",
    "Contact your school administrator to correct profile details.",
    "තොරතුරු නිවැරදි කිරීමට පාසල් පරිපාලක අමතන්න.",
    "விவரங்களைச் சரிசெய்ய பாடசாலை நிர்வாகியை அணுகவும்."
  ],
  [
    "reports",
    "Requests and reports",
    "ඉල්ලීම් හා වාර්තා",
    "கோரிக்கைகளும் அறிக்கைகளும்"
  ],
  [
    "requestType",
    "Request type",
    "ඉල්ලීම් වර්ගය",
    "கோரிக்கை வகை"
  ],
  [
    "requestListHelp",
    "Counts show your authorised requests. Open a reference to read the full record.",
    "ඔබට අවසර ඇති ඉල්ලීම් ගණන පෙන්වයි. සම්පූර්ණ වාර්තාව බැලීමට යොමු අංකය විවෘත කරන්න.",
    "உங்களுக்கு அனுமதிக்கப்பட்ட கோரிக்கைகள் காட்டப்படுகின்றன. முழு விவரத்திற்கு குறிப்பைத் திறக்கவும்."
  ],
  [
    "noRequests",
    "No requests found.",
    "ඉල්ලීම් හමු නොවීය.",
    "கோரிக்கைகள் இல்லை."
  ],
  [
    "empty",
    "No records to display.",
    "පෙන්වීමට වාර්තා නැත.",
    "காட்ட பதிவுகள் இல்லை."
  ],
  [
    "schoolSummaryPage",
    "School summary — displayed page",
    "පාසල් සාරාංශය — මෙම පිටුව",
    "பாடசாலைச் சுருக்கம் — இப்பக்கம்"
  ],
  [
    "requestDetails",
    "Request details",
    "ඉල්ලීමේ විස්තර",
    "கோரிக்கை விவரங்கள்"
  ],
  [
    "noDescription",
    "No description supplied.",
    "විස්තරයක් ලබා දී නැත.",
    "விளக்கம் வழங்கப்படவில்லை."
  ],
  [
    "allAnswers",
    "All questionnaire answers",
    "ප්‍රශ්නාවලියේ සියලු පිළිතුරු",
    "அனைத்து கேள்விப் பதில்கள்"
  ],
  [
    "replies",
    "Officer replies",
    "නිලධාරී පිළිතුරු",
    "அதிகாரியின் பதில்கள்"
  ],
  [
    "noReplies",
    "No replies yet.",
    "තවම පිළිතුරු නොමැත.",
    "இன்னும் பதில்கள் இல்லை."
  ],
  [
    "replyOptional",
    "Reply to student (optional)",
    "සිසුවාට පිළිතුර (අත්‍යවශ්‍ය නොවේ)",
    "மாணவருக்கான பதில் (விருப்பம்)"
  ],
  [
    "assignOfficer",
    "Assigned officer",
    "පැවරූ නිලධාරියා",
    "ஒதுக்கப்பட்ட அதிகாரி"
  ],
  [
    "recentActivity",
    "Recent activities",
    "මෑත ක්‍රියාකාරකම්",
    "அண்மைய செயல்பாடுகள்"
  ],
  [
    "printReport",
    "Print / save as PDF",
    "මුද්‍රණය / PDF ලෙස සුරකින්න",
    "அச்சிடு / PDF ஆக சேமி"
  ],
  [
    "popupBlocked",
    "Allow the report window in your browser and try again.",
    "බ්‍රවුසරයෙන් වාර්තා කවුළුවට අවසර දී නැවත උත්සාහ කරන්න.",
    "உலாவியில் அறிக்கைச் சாளரத்தை அனுமதித்து மீண்டும் முயற்சிக்கவும்."
  ],
  [
    "adminOverview",
    "Administration overview",
    "පරිපාලන සාරාංශය",
    "நிர்வாகச் சுருக்கம்"
  ],
  [
    "adminPrivacy",
    "Student approvals and staff account management. Confidential case details remain restricted to authorised officers.",
    "ශිෂ්‍ය අනුමැති සහ නිලධාරී ගිණුම් කළමනාකරණය. රහස්‍ය වාර්තා අදාළ බලයලත් නිලධාරීන්ට පමණක් සීමා වේ.",
    "மாணவர் ஒப்புதல் மற்றும் அதிகாரி கணக்கு நிர்வாகம். இரகசிய விவரங்கள் அங்கீகரிக்கப்பட்ட அதிகாரிகளுக்கு மட்டுமே கிடைக்கும்."
  ],
  [
    "users",
    "User management",
    "පරිශීලක කළමනාකරණය",
    "பயனர் நிர்வாகம்"
  ],
  [
    "students",
    "Students",
    "සිසුන්",
    "மாணவர்கள்"
  ],
  [
    "officers",
    "Officers",
    "නිලධාරීන්",
    "அதிகாரிகள்"
  ],
  [
    "schools",
    "Schools",
    "පාසල්",
    "பாடசாலைகள்"
  ],
  [
    "recentUsers",
    "Recently registered users",
    "මෑත ලියාපදිංචි පරිශීලකයන්",
    "அண்மையில் பதிவு செய்த பயனர்கள்"
  ],
  [
    "createUser",
    "Create user",
    "පරිශීලකයෙකු සාදන්න",
    "பயனரை உருவாக்கு"
  ],
  [
    "viewUser",
    "User details",
    "පරිශීලක විස්තර",
    "பயனர் விவரங்கள்"
  ],
  [
    "editUser",
    "Manage user",
    "පරිශීලක ගිණුම කළමනාකරණය",
    "பயனரை நிர்வகி"
  ],
  [
    "assignedSchools",
    "Assigned schools (at most one for a student)",
    "පැවරූ පාසල් (සිසුවෙකුට උපරිම එකක්)",
    "ஒதுக்கப்பட்ட பாடசாலைகள் (மாணவருக்கு அதிகபட்சம் ஒன்று)"
  ],
  [
    "assignedAreas",
    "Assigned area codes (comma separated)",
    "පැවරූ ප්‍රදේශ කේත (කොමා මඟින් වෙන් කරන්න)",
    "ஒதுக்கப்பட்ட பிரதேசக் குறியீடுகள் (காற்புள்ளியால் பிரிக்கவும்)"
  ],
  [
    "wellbeingAuthorized",
    "Approved for emotional wellbeing support",
    "මානසික යහපැවැත්ම සඳහා අනුමැතිය ඇත",
    "உளநல உதவிக்கு அங்கீகரிக்கப்பட்டவர்"
  ],
  [
    "manageAdmins",
    "May manage administrator privileges",
    "පරිපාලක බලතල කළමනාකරණයට අවසර ඇත",
    "நிர்வாகி அனுமதிகளை நிர்வகிக்கலாம்"
  ],
  [
    "deactivate",
    "Deactivate",
    "අක්‍රිය කරන්න",
    "செயலிழக்கச் செய்"
  ],
  [
    "activate",
    "Activate",
    "සක්‍රිය කරන්න",
    "செயல்படுத்து"
  ],
  [
    "confirmDeactivate",
    "Deactivate this account? Protected access will be revoked.",
    "මෙම ගිණුම අක්‍රිය කරන්නද? ආරක්ෂිත තොරතුරු ප්‍රවේශය නවත්වනු ඇත.",
    "இந்த கணக்கைச் செயலிழக்கச் செய்யவா? பாதுகாக்கப்பட்ட அணுகல் நீக்கப்படும்."
  ],
  [
    "confirmActivate",
    "Activate this account with its assigned permissions?",
    "පවරා ඇති අවසර සමඟ මෙම ගිණුම සක්‍රිය කරන්නද?",
    "ஒதுக்கப்பட்ட அனுமதிகளுடன் கணக்கைச் செயல்படுத்தவா?"
  ],
  [
    "confirmReset",
    "Generate a private password reset link for this user?",
    "මෙම පරිශීලකයා සඳහා පෞද්ගලික මුරපද සැකසුම් සබැඳියක් සාදන්නද?",
    "இந்தப் பயனருக்கு தனிப்பட்ட கடவுச்சொல் மீளமைப்பு இணைப்பை உருவாக்கவா?"
  ],
  [
    "resetLink",
    "Private password reset link",
    "පෞද්ගලික මුරපද සැකසුම් සබැඳිය",
    "தனிப்பட்ட கடவுச்சொல் மீளமைப்பு இணைப்பு"
  ],
  [
    "resetLinkHelp",
    "Give this link only to the verified account holder through an approved private channel. Do not put it in a notification.",
    "හැඳුනුම තහවුරු කළ ගිණුම් හිමියාට පමණක් අනුමත පෞද්ගලික මාර්ගයකින් ලබා දෙන්න. දැනුම්දීමකට ඇතුළත් නොකරන්න.",
    "சரிபார்க்கப்பட்ட கணக்கு உரிமையாளருக்கு அங்கீகரிக்கப்பட்ட தனிப்பட்ட வழியில் மட்டும் வழங்கவும். அறிவிப்பில் சேர்க்க வேண்டாம்."
  ],
  [
    "resetSent",
    "If an eligible email account exists, password reset instructions will be sent.",
    "අදාළ විද්‍යුත් තැපැල් ගිණුමක් තිබේ නම් මුරපද සැකසුම් උපදෙස් යවනු ඇත.",
    "தகுதியான மின்னஞ்சல் கணக்கு இருந்தால் மீளமைப்பு வழிமுறைகள் அனுப்பப்படும்."
  ],
  [
    "addSchool",
    "Add school",
    "පාසලක් එක් කරන්න",
    "பாடசாலையைச் சேர்"
  ],
  [
    "editSchool",
    "Manage school and routing",
    "පාසල හා ඉල්ලීම් යොමු කිරීම",
    "பாடசாலை மற்றும் ஒதுக்கீட்டை நிர்வகி"
  ],
  [
    "schoolCode",
    "School code",
    "පාසල් කේතය",
    "பாடசாலைக் குறியீடு"
  ],
  [
    "schoolName",
    "School name",
    "පාසලේ නම",
    "பாடசாலைப் பெயர்"
  ],
  [
    "areaCode",
    "Healthcare area code",
    "සෞඛ්‍ය ප්‍රදේශ කේතය",
    "சுகாதாரப் பிரதேசக் குறியீடு"
  ],
  [
    "noAssignment",
    "Not assigned",
    "පවරා නැත",
    "ஒதுக்கப்படவில்லை"
  ],
  [
    "route_physical",
    "Physical health recipient",
    "ශාරීරික සෞඛ්‍ය ඉල්ලීම් ලබන නිලධාරියා",
    "உடல்நலக் கோரிக்கை பெறுநர்"
  ],
  [
    "route_emotional",
    "Approved wellbeing recipient",
    "අනුමත මානසික සහාය නිලධාරියා",
    "அங்கீகரிக்கப்பட்ட உளநலப் பெறுநர்"
  ],
  [
    "route_safeguarding",
    "Child protection recipient",
    "ළමා ආරක්ෂණ ඉල්ලීම් ලබන නිලධාරියා",
    "சிறுவர் பாதுகாப்புக் கோரிக்கை பெறுநர்"
  ],
  [
    "routingHelp",
    "The first active PHI receives physical-health requests automatically. Change the receiving officer here when needed.",
    "පළමු සක්‍රීය PHI වෙත ශාරීරික සෞඛ්‍ය ඉල්ලීම් ස්වයංක්‍රීයව යැවේ. අවශ්‍ය විට ලැබෙන නිලධාරියා මෙහි වෙනස් කරන්න.",
    "முதல் செயலில் உள்ள PHI உடல்நலக் கோரிக்கைகளைத் தானாகப் பெறுவார். தேவைப்படும்போது பெறும் அதிகாரியை இங்கே மாற்றலாம்."
  ],
  [
    "educationManage",
    "Education content",
    "සෞඛ්‍ය දැනුම අන්තර්ගතය",
    "கல்வி உள்ளடக்கம்"
  ],
  [
    "educationApproval",
    "Publish only content reviewed by an appropriate health professional.",
    "සුදුසු සෞඛ්‍ය වෘත්තිකයෙකු සමාලෝචනය කළ අන්තර්ගතය පමණක් ප්‍රකාශ කරන්න.",
    "தகுதியான சுகாதார நிபுணர் மதிப்பாய்வு செய்த உள்ளடக்கத்தை மட்டும் வெளியிடவும்."
  ],
  [
    "educationRequired",
    "Complete the article code, titles and content in Sinhala, English and Tamil, and the professional review reference before saving.",
    "සුරැකීමට පෙර ලිපි කේතය, සිංහල, ඉංග්‍රීසි සහ දෙමළ මාතෘකා සහ අන්තර්ගතය, සහ වෘත්තීය සමාලෝචන යොමුව සම්පූර්ණ කරන්න.",
    "சேமிப்பதற்கு முன் கட்டுரைக் குறியீடு, சிங்களம், ஆங்கிலம், தமிழில் தலைப்புகள் மற்றும் உள்ளடக்கம், நிபுணர் மதிப்பாய்வு குறிப்பு ஆகியவற்றை நிரப்பவும்."
  ],
  [
    "articleCodeHelp",
    "Use letters A–Z, numbers, hyphens or underscores (up to 80 characters).",
    "A–Z අකුරු, ඉලක්කම්, කෙටි ඉරි හෝ යටි ඉරි භාවිත කරන්න (උපරිම අක්ෂර 80).",
    "A–Z எழுத்துகள், எண்கள், இணைப்புக்குறிகள் அல்லது அடிக்கோடுகளைப் பயன்படுத்தவும் (அதிகபட்சம் 80 எழுத்துகள்)."
  ],
  [
    "educationPublishHelp",
    "Leave unchecked to save a draft. Select this to make reviewed content visible to students.",
    "කෙටුම්පතක් ලෙස සුරැකීමට මෙය සලකුණු නොකරන්න. සමාලෝචනය කළ අන්තර්ගතය සිසුන්ට පෙන්වීමට මෙය සලකුණු කරන්න.",
    "வரைவாகச் சேமிக்க இதைத் தேர்வு செய்ய வேண்டாம். மதிப்பாய்வு செய்யப்பட்ட உள்ளடக்கத்தை மாணவர்கள் பார்க்க இதைத் தேர்வு செய்யவும்."
  ],
  [
    "educationSaving",
    "Saving article…",
    "ලිපිය සුරකිමින්…",
    "கட்டுரை சேமிக்கப்படுகிறது…"
  ],
  [
    "educationSavedDraft",
    "Draft saved. Students cannot see it yet. Article code:",
    "කෙටුම්පත සුරකින ලදී. සිසුන්ට එය තවම නොපෙනේ. ලිපි කේතය:",
    "வரைவு சேமிக்கப்பட்டது. மாணவர்கள் இதை இன்னும் பார்க்க முடியாது. கட்டுரைக் குறியீடு:"
  ],
  [
    "educationSavedPublished",
    "Article published. Students can read it in Health education. Article code:",
    "ලිපිය ප්‍රකාශ කරන ලදී. සිසුන්ට සෞඛ්‍ය දැනුම පිටුවෙන් එය කියවිය හැකිය. ලිපි කේතය:",
    "கட்டுரை வெளியிடப்பட்டது. மாணவர்கள் சுகாதாரக் கல்விப் பக்கத்தில் இதைப் படிக்கலாம். கட்டுரைக் குறியீடு:"
  ],
  [
    "educationIntro",
    "Read approved information in your language.",
    "ඔබේ භාෂාවෙන් අනුමත තොරතුරු කියවන්න.",
    "உங்கள் மொழியில் அங்கீகரிக்கப்பட்ட தகவலைப் படிக்கவும்."
  ],
  [
    "noEducation",
    "Approved learning materials will appear here.",
    "අනුමත ඉගෙනුම් තොරතුරු මෙහි පෙන්වනු ඇත.",
    "அங்கீகரிக்கப்பட்ட கற்றல் தகவல்கள் இங்கு காட்டப்படும்."
  ],
  [
    "articleId",
    "Article code (reuse to update)",
    "ලිපි කේතය (යාවත්කාලීන කිරීමට එකම කේතය)",
    "கட்டுரைக் குறியீடு (புதுப்பிக்க அதே குறியீடு)"
  ],
  [
    "title_si",
    "Title — Sinhala",
    "මාතෘකාව — සිංහල",
    "தலைப்பு — சிங்களம்"
  ],
  [
    "title_en",
    "Title — English",
    "මාතෘකාව — ඉංග්‍රීසි",
    "தலைப்பு — ஆங்கிலம்"
  ],
  [
    "title_ta",
    "Title — Tamil",
    "මාතෘකාව — දෙමළ",
    "தலைப்பு — தமிழ்"
  ],
  [
    "body_si",
    "Content — Sinhala",
    "අන්තර්ගතය — සිංහල",
    "உள்ளடக்கம் — சிங்களம்"
  ],
  [
    "body_en",
    "Content — English",
    "අන්තර්ගතය — ඉංග්‍රීසි",
    "உள்ளடக்கம் — ஆங்கிலம்"
  ],
  [
    "body_ta",
    "Content — Tamil",
    "අන්තර්ගතය — දෙමළ",
    "உள்ளடக்கம் — தமிழ்"
  ],
  [
    "reviewReference",
    "Professional review reference",
    "වෘත්තීය සමාලෝචන යොමුව",
    "நிபுணர் மதிப்பாய்வு குறிப்பு"
  ],
  [
    "published",
    "Publish approved content",
    "අනුමත අන්තර්ගතය ප්‍රකාශ කරන්න",
    "அங்கீகரிக்கப்பட்ட உள்ளடக்கத்தை வெளியிடு"
  ],
  [
    "hygiene",
    "Personal hygiene",
    "පුද්ගලික පිරිසිදුකම",
    "தனிநபர் சுகாதாரம்"
  ],
  [
    "nutrition",
    "Nutrition",
    "පෝෂණය",
    "ஊட்டச்சத்து"
  ],
  [
    "water",
    "Clean water",
    "පිරිසිදු ජලය",
    "சுத்தமான நீர்"
  ],
  [
    "exercise",
    "Physical activity",
    "ශාරීරික ක්‍රියාකාරකම්",
    "உடற்பயிற்சி"
  ],
  [
    "wellbeing",
    "Wellbeing",
    "යහපැවැත්ම",
    "நலன்"
  ],
  [
    "prevention",
    "Disease prevention",
    "රෝග වැළැක්වීම",
    "நோய் தடுப்பு"
  ],
  [
    "notificationManage",
    "Notification management",
    "දැනුම්දීම් කළමනාකරණය",
    "அறிவிப்பு நிர்வாகம்"
  ],
  [
    "notificationPrivacy",
    "Notifications contain no confidential case descriptions.",
    "දැනුම්දීම්වල රහස්‍ය වාර්තා විස්තර අඩංගු නොවේ.",
    "அறிவிப்புகளில் இரகசிய கோரிக்கை விவரங்கள் இல்லை."
  ],
  [
    "recipients",
    "Recipients (up to 30)",
    "ලබන්නන් (උපරිම 30)",
    "பெறுநர்கள் (அதிகபட்சம் 30)"
  ],
  [
    "notificationKind",
    "Notification type",
    "දැනුම්දීමේ වර්ගය",
    "அறிவிப்பு வகை"
  ],
  [
    "sendNotification",
    "Send notification",
    "දැනුම්දීම යවන්න",
    "அறிவிப்பை அனுப்பு"
  ],
  [
    "notice_announcement",
    "Please check your SchoolCare account.",
    "කරුණාකර ඔබේ SchoolCare ගිණුම පරීක්ෂා කරන්න.",
    "உங்கள் SchoolCare கணக்கைப் பார்க்கவும்."
  ],
  [
    "notice_account_updated",
    "Your account information was updated.",
    "ඔබේ ගිණුමේ තොරතුරු යාවත්කාලීන කර ඇත.",
    "உங்கள் கணக்குத் தகவல் புதுப்பிக்கப்பட்டது."
  ],
  [
    "notice_submitted",
    "Your request was received.",
    "ඔබේ ඉල්ලීම ලැබී ඇත.",
    "உங்கள் கோரிக்கை பெறப்பட்டது."
  ],
  [
    "notice_new_request",
    "A request is available for your review.",
    "සලකා බැලීම සඳහා ඉල්ලීමක් ඇත.",
    "உங்கள் பரிசீலனைக்குக் கோரிக்கை உள்ளது."
  ],
  [
    "notice_status_updated",
    "There is an update to your request.",
    "ඔබේ ඉල්ලීමට අදාළ යාවත්කාලීන කිරීමක් ඇත.",
    "உங்கள் கோரிக்கையில் புதுப்பிப்பு உள்ளது."
  ],
  [
    "markRead",
    "Mark as read",
    "කියවූ ලෙස සලකුණු කරන්න",
    "படித்ததாகக் குறி"
  ],
  [
    "read",
    "Read",
    "කියවා ඇත",
    "படிக்கப்பட்டது"
  ],
  [
    "noNotifications",
    "No notifications yet.",
    "තවම දැනුම්දීම් නැත.",
    "இன்னும் அறிவிப்புகள் இல்லை."
  ],
  [
    "errorPermission",
    "You do not have permission for this action.",
    "මෙම ක්‍රියාව සඳහා ඔබට අවසර නැත.",
    "இந்தச் செயலுக்கு உங்களுக்கு அனுமதி இல்லை."
  ],
  [
    "errorLogin",
    "Please log in to continue.",
    "ඉදිරියට යාමට පිවිසෙන්න.",
    "தொடர உள்நுழையவும்."
  ],
  [
    "errorCredentials",
    "Check your login identifier and password. If you registered with an email, use that email.",
    "පිවිසුම් හැඳුනුම සහ මුරපදය පරීක්ෂා කරන්න. විද්‍යුත් තැපෑලක් ලබා දී ලියාපදිංචි වූයේ නම් එය භාවිත කරන්න.",
    "உள்நுழைவு அடையாளத்தையும் கடவுச்சொல்லையும் சரிபார்க்கவும். மின்னஞ்சலுடன் பதிவு செய்திருந்தால் அதைப் பயன்படுத்தவும்."
  ],
  [
    "errorValidation",
    "Check the required fields and try again.",
    "අවශ්‍ය තොරතුරු පරීක්ෂා කර නැවත උත්සාහ කරන්න.",
    "தேவையான தகவலைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்."
  ],
  [
    "errorSetup",
    "This action is not available yet. Please contact your school administrator.",
    "මෙම ක්‍රියාව තවම ලබා ගත නොහැක. පාසල් පරිපාලක අමතන්න.",
    "இந்தச் செயல் இன்னும் கிடைக்கவில்லை. பாடசாலை நிர்வாகியை அணுகவும்."
  ],
  [
    "errorExists",
    "This login or admission number belongs to an existing account. Sign in or contact your administrator.",
    "මෙම පිවිසුම් නාමය හෝ ඇතුළත් වීමේ අංකය පවතින ගිණුමකට අයත් වේ. පිවිසෙන්න හෝ පරිපාලකයා අමතන්න.",
    "இந்த உள்நுழைவு அல்லது சேர்க்கை எண் ஏற்கனவே உள்ள கணக்கிற்கு உரியது. உள்நுழையவும் அல்லது நிர்வாகியைத் தொடர்புகொள்ளவும்."
  ],
  [
    "errorConflict",
    "This record changed. Refresh it before saving again.",
    "මෙම වාර්තාව වෙනස් වී ඇත. නැවත සුරැකීමට පෙර පූරණය කරන්න.",
    "இந்தப் பதிவு மாறியுள்ளது. சேமிக்கும் முன் புதுப்பிக்கவும்."
  ],
  [
    "errorRate",
    "Too many attempts. Please try again later.",
    "උත්සාහ ගණන වැඩියි. පසුව නැවත උත්සාහ කරන්න.",
    "அதிக முயற்சிகள். பின்னர் மீண்டும் முயற்சிக்கவும்."
  ],
  [
    "errorPassword",
    "Use a password of at least 10 characters.",
    "අවම අක්ෂර 10ක මුරපදයක් භාවිත කරන්න.",
    "குறைந்தது 10 எழுத்துகள் கொண்ட கடவுச்சொல்லைப் பயன்படுத்தவும்."
  ],
  [
    "errorRelogin",
    "Please log in again before changing your password.",
    "මුරපදය වෙනස් කිරීමට පෙර නැවත පිවිසෙන්න.",
    "கடவுச்சொல்லை மாற்றும் முன் மீண்டும் உள்நுழையவும்."
  ],
  [
    "errorService",
    "The service is unavailable. Your action has not been confirmed. Please retry or contact your school.",
    "සේවාව දැන් ලබා ගත නොහැක. ඔබේ ක්‍රියාව සාර්ථක වූ බව තහවුරු කර නැත. නැවත උත්සාහ කරන්න හෝ පාසල අමතන්න.",
    "சேவை கிடைக்கவில்லை. உங்கள் செயல் உறுதி செய்யப்படவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது பாடசாலையை அணுகவும்."
  ],
  [
    "audit_student_enroll",
    "Student enrolled",
    "ශිෂ්‍ය ලියාපදිංචිය",
    "மாணவர் பதிவு"
  ],
  [
    "audit_user_create",
    "Account created",
    "ගිණුම සාදන ලදී",
    "கணக்கு உருவாக்கப்பட்டது"
  ],
  [
    "audit_user_update",
    "Account / permissions updated",
    "ගිණුම / අවසර යාවත්කාලීන කළා",
    "கணக்கு / அனுமதிகள் புதுப்பிக்கப்பட்டன"
  ],
  [
    "audit_school_update",
    "School / routing updated",
    "පාසල / පැවරීම් යාවත්කාලීන කළා",
    "பாடசாலை / ஒதுக்கீடு புதுப்பிக்கப்பட்டது"
  ],
  [
    "audit_enrollment_create",
    "Enrollment code issued",
    "ලියාපදිංචි කේතයක් නිකුත් කළා",
    "பதிவு குறியீடு வழங்கப்பட்டது"
  ],
  [
    "audit_user_reset_link",
    "Password reset initiated",
    "මුරපද සැකසීම ආරම්භ කළා",
    "கடவுச்சொல் மீளமைப்பு தொடங்கப்பட்டது"
  ],
  [
    "audit_notification_send",
    "Notification sent",
    "දැනුම්දීම යවන ලදී",
    "அறிவிப்பு அனுப்பப்பட்டது"
  ],
  [
    "audit_education_update",
    "Education content updated",
    "දැනුම අන්තර්ගතය යාවත්කාලීන කළා",
    "கல்வி உள்ளடக்கம் புதுப்பிக்கப்பட்டது"
  ],
  [
    "audit_student_register",
    "Student registered",
    "ශිෂ්‍යයා ලියාපදිංචි විය",
    "மாணவர் பதிவு செய்யப்பட்டார்"
  ],
  [
    "approvalPending",
    "Your account is waiting for administrator approval. You can send requests once it is approved.",
    "ඔබේ ගිණුම පරිපාලක අනුමැතිය බලාපොරොත්තුවෙන් ඇත. අනුමත වූ පසු ඉල්ලීම් යැවිය හැකිය.",
    "உங்கள் கணக்கு நிர்வாகியின் ஒப்புதலுக்காகக் காத்திருக்கிறது. ஒப்புதல் கிடைத்ததும் கோரிக்கைகளை அனுப்பலாம்."
  ],
  [
    "approveStudents",
    "Approve students",
    "ශිෂ්‍ය ගිණුම් අනුමත කරන්න",
    "மாணவர்களுக்கு ஒப்புதல் அளி"
  ],
  [
    "approveStudent",
    "Approve",
    "අනුමත කරන්න",
    "ஒப்புதல் அளி"
  ],
  [
    "revokeApproval",
    "Remove approval",
    "අනුමැතිය ඉවත් කරන්න",
    "ஒப்புதலை நீக்கு"
  ],
  [
    "approvalStatus",
    "Approval",
    "අනුමැතිය",
    "ஒப்புதல்"
  ],
  [
    "approved",
    "Approved",
    "අනුමතයි",
    "ஒப்புதல் அளிக்கப்பட்டது"
  ],
  [
    "awaitingApproval",
    "Awaiting approval",
    "අනුමැතිය බලාපොරොත්තුවෙන්",
    "ஒப்புதலுக்காகக் காத்திருக்கிறது"
  ],
  [
    "approvalHelp",
    "Review the student details and approve their account to allow requests. No school assignment is needed.",
    "ශිෂ්‍ය තොරතුරු පරීක්ෂා කර ඉල්ලීම් යැවීමට ගිණුම අනුමත කරන්න. පාසලක් පැවරීම අවශ්‍ය නැත.",
    "மாணவர் விவரங்களைச் சரிபார்த்து கோரிக்கைகளை அனுப்ப கணக்கிற்கு ஒப்புதல் அளிக்கவும். பாடசாலை ஒதுக்கீடு தேவையில்லை."
  ],
  [
    "confirmApproveStudent",
    "Approve this student to send requests?",
    "මෙම ශිෂ්‍යයාට ඉල්ලීම් යැවීමට අනුමැතිය දෙන්නද?",
    "இந்த மாணவர் கோரிக்கைகளை அனுப்ப ஒப்புதல் அளிக்கவா?"
  ],
  [
    "confirmRevokeApproval",
    "Remove approval for new requests? Existing records will be kept.",
    "නව ඉල්ලීම් සඳහා අනුමැතිය ඉවත් කරන්නද? පවතින වාර්තා සුරැකේ.",
    "புதிய கோரிக்கைகளுக்கான ஒப்புதலை நீக்கவா? ஏற்கனவே உள்ள பதிவுகள் பாதுகாக்கப்படும்."
  ],
  [
    "phis",
    "PHIs",
    "මහජන සෞඛ්‍ය පරීක්ෂකවරු",
    "பொது சுகாதார பரிசோதகர்கள்"
  ],
  [
    "addPhi",
    "Add PHI",
    "PHI එක් කරන්න",
    "PHI சேர்க்கவும்"
  ],
  [
    "initialPassword",
    "Initial password (at least 10 characters)",
    "ආරම්භක මුරපදය (අවම අක්ෂර 10ක්)",
    "ஆரம்பக் கடவுச்சொல் (குறைந்தது 10 எழுத்துகள்)"
  ],
  [
    "phiHelp",
    "Create a PHI login and share these details privately with the officer. The first PHI receives physical-health requests automatically.",
    "PHI ගිණුමක් සාදා මෙම තොරතුරු නිලධාරියාට පෞද්ගලිකව ලබා දෙන්න. පළමු PHI වෙත ශාරීරික සෞඛ්‍ය ඉල්ලීම් ස්වයංක්‍රීයව යැවේ.",
    "PHI கணக்கை உருவாக்கி விவரங்களை அதிகாரியிடம் தனிப்பட்ட முறையில் பகிரவும். முதல் PHI உடல்நலக் கோரிக்கைகளைத் தானாகப் பெறுவார்."
  ],
  [
    "requestRouting",
    "Receiving officers",
    "ඉල්ලීම් ලබන නිලධාරීන්",
    "கோரிக்கைகளைப் பெறும் அதிகாரிகள்"
  ],
  [
    "requestQueued",
    "Your request is saved and waiting for a health officer to be assigned.",
    "ඔබේ ඉල්ලීම සුරැකී ඇත. සෞඛ්‍ය නිලධාරියෙකු පැවරෙන තුරු රැඳී සිටී.",
    "உங்கள் கோரிக்கை சேமிக்கப்பட்டது. சுகாதார அதிகாரி ஒதுக்கப்படுவதற்காகக் காத்திருக்கிறது."
  ],
  [
    "audit_student_approve",
    "Student approved",
    "ශිෂ්‍ය ගිණුම අනුමත කළා",
    "மாணவர் கணக்கு அங்கீகரிக்கப்பட்டது"
  ],
  [
    "audit_student_unapprove",
    "Student approval removed",
    "ශිෂ්‍ය අනුමැතිය ඉවත් කළා",
    "மாணவர் ஒப்புதல் நீக்கப்பட்டது"
  ],
  [
    "audit_routing_update",
    "Receiving officer updated",
    "ලබන නිලධාරියා යාවත්කාලීන කළා",
    "பெறும் அதிகாரி புதுப்பிக்கப்பட்டார்"
  ]
];
workspaceText.forEach(([key,en,si,ta])=>{translations.en[key]=en;translations.si[key]=si;translations.ta[key]=ta;});
['si','en','ta'].forEach(l=>{
  translations[l].admissionLabel=translations[l].email+' / '+translations[l].admission;
  translations[l].passwordPlaceholder=translations[l].errorPassword;
  translations[l].welcomeIntro=translations[l].registrationHelp;
  translations[l].portalRegisterBtn=translations[l].registerAction;
  translations[l].portalLoginBtn=translations[l].loginAction;
  translations[l].studentPortalDesc=translations[l].studentCare;
  translations[l].officerPortalDesc=translations[l].officerApproval;
  translations[l].privacy=translations[l].registrationPrivacy;
});
Object.assign(translations.ta,{stepPortal:'படி 02 · தளத்தைத் தேர்ந்தெடு',portalTitle:'உங்கள் தளத்தைத் தேர்ந்தெடுக்கவும்',portalHint:'மாணவர் அல்லது அதிகாரி உள்நுழைவைத் தேர்ந்தெடுக்கவும்.',studentPortalTitle:'மாணவர் தளம்',officerPortalTitle:'சுகாதார அதிகாரி தளம்',backToPortal:'← தளத் தேர்வுக்குத் திரும்பு'});
