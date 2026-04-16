import { Suspense, lazy, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useLanguage } from '../context/LanguageContext';

const Hospital3DViewer = lazy(() => import('../components/threeD/Hospital3DViewer.jsx'));

const content = {
  fr: {
    code: 'FR',
    dir: 'ltr',
    topLabel: 'Hôpital Intelligent - Plateforme Hospitalière Intégrée',
    emergency: 'Urgences',
    heroBadge: 'Hôpital Intelligent - ERP Hospitalier Sécurisé',
    heroTitle: 'Bienvenue sur la plateforme numérique de votre hôpital',
    heroText:
      'Une expérience numérique claire pour les patients, visiteurs et professionnels: accueil, orientation, services hospitaliers, actualités et accès ERP sécurisé.',
    login: 'Se connecter',
    register: 'Inscription',
    faceLogin: 'Connexion faciale',
    qrSession: 'Session QR',
    rdv: 'Prendre rendez-vous',
    stats: [
      { label: 'Hôpital', value: '01' },
      { label: 'Spécialités', value: '32' },
      { label: 'Médecins', value: '460+' },
      { label: 'Lits', value: '1200' },
    ],
    établissements: 'Informations de l hôpital',
    hospitals: ['Hôpital Intelligent - Bâtiment principal', 'Accueil et orientation patients', 'Services cliniques et hospitalisation', 'Plateau technique et imagerie'],
    address: 'Adresse de l hôpital: 8, Rue Lahcen El Arjoun, Casablanca 20100 (informations fictives de démo)',
    careTitle: 'Offres de soins',
    careSubtitle: 'Consultation, hospitalisation, exploration et urgences',
    careNote: 'Parcours coordonné pour une meilleure qualité de soin',
    galleryTitle: 'Découvrir l’hôpital en images',
    galleryText: 'Un aperçu visuel de nos espaces de soins, de nos équipes et de l’accueil des patients.',
    photoCards: [
      {
        title: 'Accueil principal',
        text: 'Espace d’orientation et d’information pour les patients et visiteurs.',
        alt: 'Hall d accueil hospitalier moderne',
      },
      {
        title: 'Unité de soins',
        text: 'Salles équipées pour une prise en charge sécurisée et confortable.',
        alt: 'Service hospitalier avec equipes medicales',
      },
      {
        title: 'Plateau technique',
        text: 'Équipements de diagnostic et d’imagerie de nouvelle génération.',
        alt: 'Equipements medicaux en milieu hospitalier',
      },
    ],
    services: [
      { title: 'Urgences', subtitle: '24h/24 - 7j/7', color: 'bg-rose-100 text-rose-800' },
      { title: 'Consultation', subtitle: 'Médecine générale et spécialisée', color: 'bg-cyan-100 text-cyan-800' },
      { title: 'Hospitalisation', subtitle: 'Médecine, chirurgie, pédiatrie', color: 'bg-emerald-100 text-emerald-800' },
      { title: 'Imagerie', subtitle: 'Scanner, IRM, radiologie', color: 'bg-indigo-100 text-indigo-800' },
    ],
    quick: [
      {
        title: 'Patients et visiteurs',
        text: 'Informations pratiques, admissions, horaires de visite et accompagnement.',
      },
      {
        title: 'Professionnels de santé',
        text: 'Coordination des soins, dossiers médicaux et activité clinique.',
      },
      {
        title: 'Formation et recherche',
        text: 'Innovation hospitalière, qualité de service et amélioration continue des soins.',
      },
    ],
    seeMore: 'Voir plus',
    newsTitle: 'Actualités et communiqués',
    newsTag: 'ACTUALITÉS',
    news: [
      {
        category: 'Actualité',
        title: 'Journée de sensibilisation à la santé cardio-vasculaire',
        date: '12 Avril 2026',
      },
      {
        category: 'Communiqué',
        title: 'Nouveau parcours digital pour les rendez-vous de consultation',
        date: '08 Avril 2026',
      },
      {
        category: 'Annonce',
        title: 'Recrutement: infirmiers polyvalents et techniciens imagerie',
        date: '31 Mars 2026',
      },
    ],
    tabs: ['Presse', 'Médiathèque', 'Annonces', 'Agenda'],
    location: 'Notre emplacement',
    mapContact: 'Carte et contact',
    quickHub: 'Hub d actions utiles',
    quickHubText: 'Trouvez rapidement la bonne section et ouvrez le bon parcours en un clic.',
    quickHubSearch: 'Rechercher une action ou un service...',
    quickHubOpen: 'Ouvrir',
    quickHubEmpty: 'Aucun resultat. Essayez un autre mot-cle.',
    quickHubItems: [
      { title: 'Acces patient', text: 'Connexion au portail patient pour suivi, dossier et rendez-vous.', badge: 'Portail', href: '/login' },
      { title: 'Creer un compte', text: 'Inscription rapide pour nouveau patient.', badge: 'Compte', href: '/register' },
      { title: 'Services hospitaliers', text: 'Explorer les offres de soins et specialites.', badge: 'Soins', href: '#services' },
      { title: 'Actualites', text: 'Consulter les communiques et annonces recentes.', badge: 'Info', href: '#actualites' },
      { title: 'Nous contacter', text: 'Coordonnees et localisation de l hopital.', badge: 'Contact', href: '#contact' },
      { title: 'Retour accueil', text: 'Revenir en haut de la page d accueil.', badge: 'Accueil', href: '/' },
    ],
    supportHub: 'Centre de contact rapide',
    supportHubText: 'Choisissez le motif et accedez au canal adapte sans formulaire lourd.',
    supportActions: [
      { title: 'Urgence medicale', detail: 'Appelez immediatement le standard urgence', href: 'tel:+212522991111' },
      { title: 'Information generale', detail: 'Consultez les services et horaires', href: '#services' },
      { title: 'Acces ERP securise', detail: 'Connexion des utilisateurs internes', href: '/login' },
    ],
    supportHint: 'Pour toute situation critique, privilegiez la ligne urgence.',
    complaint: 'Reclamation',
    complaintText: 'Un espace dedie aux retours, suggestions et reclamations usagers.',
    complaintName: 'Nom complet',
    complaintEmail: 'Adresse email',
    complaintMessage: 'Decrivez votre demande ou reclamation',
    complaintHint: 'Notre equipe qualite vous recontacte dans les meilleurs delais.',
    send: 'Envoyer',
    contactTitle: 'Contact direct',
    contactText: 'Notre equipe d accueil reste disponible pour vous orienter rapidement.',
    contactAddressLabel: 'Adresse',
    contactPhoneLabel: 'Telephone',
    contactEmailLabel: 'Email',
    footerTag: 'Portail ERP Hospitalier',
    footerTitle: 'Un hôpital unique, moderne et orienté service',
    footerText:
      'Administration, médecins, infirmières et patients accèdent à une plateforme unique pour fluidifier l organisation de l hôpital.',
    portal: 'Accéder au portail',
  },
  en: {
    code: 'EN',
    dir: 'ltr',
    topLabel: 'Smart Hospital - Integrated Hospital Platform',
    emergency: 'Emergency',
    heroBadge: 'Smart Hospital - Secure ERP Access',
    heroTitle: 'Welcome to your hospital digital platform',
    heroText:
      'A clear digital experience for patients, visitors and professionals: reception, guidance, hospital services, news and secure ERP access.',
    login: 'Sign in',
    register: 'Register',
    faceLogin: 'Face login',
    qrSession: 'QR session',
    rdv: 'Book appointment',
    stats: [
      { label: 'Hospital', value: '01' },
      { label: 'Specialties', value: '32' },
      { label: 'Doctors', value: '460+' },
      { label: 'Beds', value: '1200' },
    ],
    établissements: 'Hospital information',
    hospitals: ['Smart Hospital - Main building', 'Patient reception and guidance', 'Clinical and hospitalization services', 'Technical and imaging unit'],
    address: 'Hospital address: 8, Rue Lahcen El Arjoun, Casablanca 20100 (demo fictional data)',
    careTitle: 'Care offers',
    careSubtitle: 'Consultation, hospitalization, diagnostics and emergency',
    careNote: 'Coordinated care pathway for better quality outcomes',
    galleryTitle: 'Hospital in pictures',
    galleryText: 'A visual overview of our care spaces, teams and patient reception areas.',
    photoCards: [
      {
        title: 'Main reception',
        text: 'Guidance and information area for patients and visitors.',
        alt: 'Modern hospital reception hall',
      },
      {
        title: 'Care unit',
        text: 'Equipped rooms for safe and comfortable patient care.',
        alt: 'Hospital care unit with medical staff',
      },
      {
        title: 'Technical platform',
        text: 'Advanced diagnostic and imaging equipment.',
        alt: 'Medical imaging equipment in hospital',
      },
    ],
    services: [
      { title: 'Emergency', subtitle: '24/7 care', color: 'bg-rose-100 text-rose-800' },
      { title: 'Consultation', subtitle: 'General and specialized medicine', color: 'bg-cyan-100 text-cyan-800' },
      { title: 'Hospitalization', subtitle: 'Medicine, surgery, pediatrics', color: 'bg-emerald-100 text-emerald-800' },
      { title: 'Imaging', subtitle: 'CT, MRI, radiology', color: 'bg-indigo-100 text-indigo-800' },
    ],
    quick: [
      {
        title: 'Patients & visitors',
        text: 'Practical information, admissions, visiting hours and support.',
      },
      {
        title: 'Healthcare professionals',
        text: 'Care coordination, medical records and clinical activity.',
      },
      {
        title: 'Education & research',
        text: 'Hospital innovation, quality of care and continuous service improvement.',
      },
    ],
    seeMore: 'Learn more',
    newsTitle: 'News & announcements',
    newsTag: 'NEWS',
    news: [
      {
        category: 'News',
        title: 'Cardiovascular awareness day at the hospital',
        date: 'April 12, 2026',
      },
      {
        category: 'Press release',
        title: 'New digital consultation appointment pathway',
        date: 'April 08, 2026',
      },
      {
        category: 'Announcement',
        title: 'Recruitment: polyvalent nurses and imaging technicians',
        date: 'March 31, 2026',
      },
    ],
    tabs: ['Press', 'Media', 'Announcements', 'Agenda'],
    location: 'Our location',
    mapContact: 'Map & contact',
    quickHub: 'Useful actions hub',
    quickHubText: 'Find the right section quickly and open the right pathway in one click.',
    quickHubSearch: 'Search for an action or service...',
    quickHubOpen: 'Open',
    quickHubEmpty: 'No result. Try another keyword.',
    quickHubItems: [
      { title: 'Patient access', text: 'Sign in to the patient portal for follow-up and appointments.', badge: 'Portal', href: '/login' },
      { title: 'Create account', text: 'Quick registration for new patient access.', badge: 'Account', href: '/register' },
      { title: 'Hospital services', text: 'Browse care offers and specialties.', badge: 'Care', href: '#services' },
      { title: 'News', text: 'Read latest announcements and updates.', badge: 'News', href: '#actualites' },
      { title: 'Contact us', text: 'Hospital contact details and location.', badge: 'Contact', href: '#contact' },
      { title: 'Back to top', text: 'Return to the top of the homepage.', badge: 'Home', href: '/' },
    ],
    supportHub: 'Quick contact center',
    supportHubText: 'Choose your request and use the right channel without heavy forms.',
    supportActions: [
      { title: 'Medical emergency', detail: 'Call emergency line immediately', href: 'tel:+212522991111' },
      { title: 'General information', detail: 'View services and schedules', href: '#services' },
      { title: 'Secure ERP access', detail: 'Sign in for internal users', href: '/login' },
    ],
    supportHint: 'For critical situations, use the emergency line first.',
    complaint: 'Complaint',
    complaintText: 'A dedicated area for feedback, suggestions and complaints.',
    complaintName: 'Full name',
    complaintEmail: 'Email address',
    complaintMessage: 'Describe your request or complaint',
    complaintHint: 'Our quality team will get back to you as soon as possible.',
    send: 'Submit',
    contactTitle: 'Direct contact',
    contactText: 'Our reception team is available to guide you quickly.',
    contactAddressLabel: 'Address',
    contactPhoneLabel: 'Phone',
    contactEmailLabel: 'Email',
    footerTag: 'Hospital ERP Portal',
    footerTitle: 'One modern hospital, service-oriented',
    footerText:
      'Administrators, doctors, nurses and patients access one platform to streamline hospital operations.',
    portal: 'Go to portal',
  },
  ar: {
    code: 'AR',
    dir: 'rtl',
    topLabel: 'المستشفى الذكي - المنصة الاستشفائية المندمجة',
    emergency: 'الطوارئ',
    heroBadge: 'المستشفى الذكي - ولوج آمن إلى منصة التدبير',
    heroTitle: 'مرحباً بكم في المنصة الرقمية للمستشفى',
    heroText:
      'تجربة رقمية واضحة للمرضى والزوار والمهنيين: الاستقبال، التوجيه، الخدمات الاستشفائية، المستجدات، والولوج الآمن إلى منصة التدبير.',
    login: 'تسجيل الدخول',
    register: 'التسجيل',
    faceLogin: 'الولوج عبر الوجه',
    qrSession: 'جلسة QR',
    rdv: 'حجز موعد',
    stats: [
      { label: 'المستشفى', value: '01' },
      { label: 'التخصصات', value: '32' },
      { label: 'الأطباء', value: '+460' },
      { label: 'الأسرة', value: '1200' },
    ],
    établissements: 'معلومات المستشفى',
    hospitals: ['المستشفى الذكي - المبنى الرئيسي', 'استقبال وتوجيه المرضى', 'خدمات الاستشفاء والعلاج', 'وحدة التقنيات والتصوير الطبي'],
    address: 'عنوان المستشفى: 8 شارع الحسن العرجون، الدار البيضاء 20100 (معطيات تجريبية)',
    careTitle: 'خدمات العلاج',
    careSubtitle: 'الاستشارة، الاستشفاء، الفحوصات، والطوارئ',
    careNote: 'مسار علاجي منسق لضمان جودة أفضل',
    galleryTitle: 'المستشفى بالصور',
    galleryText: 'نظرة بصرية على فضاءات العلاج، الفرق الطبية، ومناطق استقبال المرضى.',
    photoCards: [
      {
        title: 'الاستقبال الرئيسي',
        text: 'فضاء التوجيه والمعلومات للمرضى والزوار.',
        alt: 'قاعة استقبال حديثة في المستشفى',
      },
      {
        title: 'وحدة العلاجات',
        text: 'غرف مجهزة لرعاية آمنة ومريحة.',
        alt: 'وحدة علاج بالمستشفى مع طاقم طبي',
      },
      {
        title: 'المنصة التقنية',
        text: 'أجهزة حديثة للتشخيص والتصوير الطبي.',
        alt: 'معدات تصوير طبي داخل المستشفى',
      },
    ],
    services: [
      { title: 'الطوارئ', subtitle: '24/24 و 7/7', color: 'bg-rose-100 text-rose-800' },
      { title: 'الاستشارة', subtitle: 'طب عام ومتخصص', color: 'bg-cyan-100 text-cyan-800' },
      { title: 'الاستشفاء', subtitle: 'طب، جراحة، طب الأطفال', color: 'bg-emerald-100 text-emerald-800' },
      { title: 'التصوير الطبي', subtitle: 'سكانير، رنين مغناطيسي، أشعة', color: 'bg-indigo-100 text-indigo-800' },
    ],
    quick: [
      {
        title: 'المرضى والزوار',
        text: 'معلومات عملية، الولوج، مواعيد الزيارة والمواكبة.',
      },
      {
        title: 'مهنيّو الصحة',
        text: 'تنسيق العلاجات، الملفات الطبية، والنشاط السريري.',
      },
      {
        title: 'التكوين والبحث',
        text: 'ابتكار استشفائي، جودة الخدمات، وتحسين مستمر لمسار العلاج.',
      },
    ],
    seeMore: 'عرض المزيد',
    newsTitle: 'المستجدات والبلاغات',
    newsTag: 'مستجدات',
    news: [
      {
        category: 'مستجد',
        title: 'يوم تحسيسي حول صحة القلب والشرايين',
        date: '12 أبريل 2026',
      },
      {
        category: 'بلاغ',
        title: 'إطلاق مسار رقمي جديد لمواعيد الاستشارة',
        date: '08 أبريل 2026',
      },
      {
        category: 'إعلان',
        title: 'توظيف: ممرضون متعددو الاختصاص وتقنيو التصوير',
        date: '31 مارس 2026',
      },
    ],
    tabs: ['الصحافة', 'الوسائط', 'الإعلانات', 'الأجندة'],
    location: 'موقعنا',
    mapContact: 'الخريطة ووسائل الاتصال',
    quickHub: 'مركز الإجراءات المفيدة',
    quickHubText: 'ابحث بسرعة عن الخدمة المناسبة وافتح المسار الصحيح بنقرة واحدة.',
    quickHubSearch: 'ابحث عن إجراء أو خدمة...',
    quickHubOpen: 'فتح',
    quickHubEmpty: 'لا توجد نتائج. جرب كلمة أخرى.',
    quickHubItems: [
      { title: 'ولوج المريض', text: 'الدخول إلى بوابة المريض للمتابعة والمواعيد.', badge: 'بوابة', href: '/login' },
      { title: 'إنشاء حساب', text: 'تسجيل سريع للمريض الجديد.', badge: 'حساب', href: '/register' },
      { title: 'الخدمات الاستشفائية', text: 'استكشاف العلاجات والتخصصات.', badge: 'علاج', href: '#services' },
      { title: 'المستجدات', text: 'الاطلاع على آخر الإعلانات والبلاغات.', badge: 'أخبار', href: '#actualites' },
      { title: 'اتصل بنا', text: 'بيانات التواصل وموقع المستشفى.', badge: 'اتصال', href: '#contact' },
      { title: 'الرجوع للأعلى', text: 'العودة إلى أعلى صفحة الاستقبال.', badge: 'الرئيسية', href: '/' },
    ],
    supportHub: 'مركز تواصل سريع',
    supportHubText: 'اختر نوع الطلب واستعمل القناة المناسبة بدون استمارة طويلة.',
    supportActions: [
      { title: 'حالة طبية مستعجلة', detail: 'اتصل فوراً بخط الطوارئ', href: 'tel:+212522991111' },
      { title: 'معلومة عامة', detail: 'اطلع على الخدمات والتوقيت', href: '#services' },
      { title: 'ولوج ERP الآمن', detail: 'دخول المستخدمين الداخليين', href: '/login' },
    ],
    supportHint: 'في الحالات الحرجة، استعمل خط الطوارئ أولاً.',
    complaint: 'شكاية',
    complaintText: 'فضاء مخصص للملاحظات والاقتراحات والشكايات.',
    complaintName: 'الاسم الكامل',
    complaintEmail: 'البريد الإلكتروني',
    complaintMessage: 'اكتب طلبك او شكايتك',
    complaintHint: 'سيتم التواصل معك من طرف فريق الجودة في اقرب وقت.',
    send: 'ارسال',
    contactTitle: 'تواصل مباشر',
    contactText: 'فريق الاستقبال رهن اشارتكم لتوجيهكم بسرعة.',
    contactAddressLabel: 'العنوان',
    contactPhoneLabel: 'الهاتف',
    contactEmailLabel: 'البريد الالكتروني',
    footerTag: 'بوابة تدبير المستشفى',
    footerTitle: 'مستشفى واحد حديث وموجّه للخدمة',
    footerText: 'الإدارة والأطباء والممرضون والمرضى يلجون منصة واحدة لتسهيل التنظيم الاستشفائي.',
    portal: 'الدخول إلى البوابة',
  },
};

const HomePage = () => {
  const { lang, dir } = useLanguage();
  const [quickQuery, setQuickQuery] = useState('');
  const t = useMemo(() => content[lang], [lang]);
  const quickHubItems = useMemo(() => {
    const keyword = quickQuery.trim().toLowerCase();
    if (!keyword) {
      return t.quickHubItems;
    }

    return t.quickHubItems.filter((item) => {
      const line = `${item.title} ${item.text} ${item.badge}`.toLowerCase();
      return line.includes(keyword);
    });
  }, [quickQuery, t]);
  const photoSources = [
    'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1200&q=80',
  ];
  const threeDSection = useMemo(() => {
    if (lang === 'ar') {
      return {
        title: 'جولة ثلاثية الأبعاد للمجمع الاستشفائي',
        text: 'استكشف النموذج المعماري التفاعلي للمستشفى مع نفس تجربة العرض ثلاثي الأبعاد المعتمدة في النسخة المرجعية.',
        cta: 'التنقل داخل المستشفى',
      };
    }

    if (lang === 'en') {
      return {
        title: '3D Hospital Experience',
        text: 'Explore the interactive architectural model with the same 3D behavior as the reference implementation.',
        cta: 'Navigate Inside Hospital',
      };
    }

    return {
      title: 'Expérience 3D du complexe hospitalier',
      text: 'Explorez la maquette architecturale interactive avec la même logique 3D que la version de référence.',
      cta: 'Naviguer dans l hopital',
    };
  }, [lang]);

  return (
    <div dir={dir} className="app-page pb-10">
      <div className="px-4 pt-6 sm:px-8">
        <div className="app-shell flex flex-col gap-8 sm:gap-10">
        <Navbar />

        <main className="grid gap-6 sm:gap-8">
          <section className="app-panel-strong grid gap-8 p-8 lg:grid-cols-[1.15fr_0.85fr] lg:p-12">
            <div className="space-y-6">
              <p className="inline-flex rounded-full bg-cyan-100 px-4 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">
                {t.heroBadge}
              </p>
              <h1 className="text-4xl font-bold leading-tight text-slate-900 sm:text-5xl">
                {t.heroTitle}
              </h1>
              <p className="max-w-2xl text-lg text-slate-600">
                {t.heroText}
              </p>

              <div className="flex flex-wrap gap-3">
                  <Link to="/register" className="app-button-secondary px-6 py-3 text-base">
                    {t.register}
                  </Link>
                  <Link to="/login" className="app-button-primary px-6 py-3 text-base">
                    {t.login}
                  </Link>
                  <Link to="/auth/face-login" className="app-button-secondary px-6 py-3 text-base">
                    {t.faceLogin}
                  </Link>
                  <Link to="/auth/qr-session" className="app-button-secondary px-6 py-3 text-base">
                    {t.qrSession}
                  </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                {t.stats.map((item) => (
                  <div key={item.label} className="app-panel-soft p-4">
                    <p className="text-xs uppercase tracking-widest text-slate-500">{item.label}</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-[linear-gradient(165deg,_#082f49_0%,_#0f172a_55%,_#155e75_100%)] p-6 text-slate-100 shadow-lg">
              <h2 className="text-2xl font-semibold">{t.établissements}</h2>
              <div className="mt-4 grid gap-3 text-sm">
                {t.hospitals.map((item) => (
                  <div key={item} className="rounded-xl border border-slate-600 bg-slate-800/85 p-4">
                    {item}
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl border border-cyan-400/30 bg-cyan-400/10 p-4 text-xs text-cyan-100">
                {t.address}
              </div>
            </div>
          </section>

          <section className="app-panel-strong p-6 sm:p-8">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">3D</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">{threeDSection.title}</h2>
              </div>
              <div className="flex max-w-2xl flex-col items-start gap-3">
                <p className="text-sm text-slate-500">{threeDSection.text}</p>
                <Link to="/hospital/navigation" className="app-button-secondary px-4 py-2 text-sm">
                  {threeDSection.cta}
                </Link>
              </div>
            </div>

            <div className="h-[360px] w-full sm:h-[430px] lg:h-[520px]">
              <Suspense
                fallback={(
                  <div className="app-panel-soft flex h-full items-center justify-center text-sm font-semibold text-slate-500">
                    Chargement de l experience 3D...
                  </div>
                )}
              >
                <Hospital3DViewer />
              </Suspense>
            </div>
          </section>

          <section id="services" className="app-panel-strong p-7 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">{t.careTitle}</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">{t.careSubtitle}</h2>
              </div>
              <p className="text-sm text-slate-500">{t.careNote}</p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {t.services.map((service) => (
                <article key={service.title} className="rounded-2xl border border-slate-200 bg-white/80 p-5 transition hover:-translate-y-1 hover:shadow-md">
                  <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${service.color}`}>{service.title}</span>
                  <h3 className="mt-3 text-lg font-semibold text-slate-900">{service.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{service.subtitle}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="app-panel-strong p-7 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">Galerie</p>
                <h2 className="mt-2 text-3xl font-bold text-slate-900">{t.galleryTitle}</h2>
              </div>
              <p className="max-w-xl text-sm text-slate-500">{t.galleryText}</p>
            </div>

            <div className="mt-8 grid gap-5 lg:grid-cols-3">
              {t.photoCards.map((photo, index) => (
                <article key={photo.title} className="overflow-hidden rounded-2xl border border-slate-200 bg-white/80 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                  <img src={photoSources[index]} alt={photo.alt} className="h-56 w-full object-cover" loading="lazy" />
                  <div className="p-4">
                    <h3 className="text-lg font-semibold text-slate-900">{photo.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{photo.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-3">
            {t.quick.map((item) => (
              <article key={item.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="text-xl font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{item.text}</p>
                <button className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700">
                  {t.seeMore}
                </button>
              </article>
            ))}
          </section>

          <section id="actualites" className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <article className="rounded-3xl border border-slate-200 bg-white p-7 shadow-lg sm:p-9">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-3xl font-bold text-slate-900">{t.newsTitle}</h2>
                <span className="rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-700">{t.newsTag}</span>
              </div>

              <div className="mt-6 space-y-3">
                {t.news.map((item) => (
                  <div key={item.title} className="rounded-2xl border border-slate-200 p-4 transition hover:border-cyan-300">
                    <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">{item.category}</p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">{item.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{item.date}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-4">
                {t.tabs.map((tab) => (
                  <button key={tab} className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-700">
                    {tab}
                  </button>
                ))}
              </div>
            </article>

            <article className="rounded-3xl border border-slate-200 bg-white p-7 shadow-lg sm:p-9">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-700">{t.location}</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-900">{t.mapContact}</h2>

              <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200">
                <iframe
                  title="Carte hopital"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=-7.67%2C33.55%2C-7.58%2C33.61&layer=mapnik"
                  className="h-52 w-full"
                />
              </div>

              <div className="mt-4 space-y-2 text-sm text-slate-600">
                <p>📍 8, Rue Lahcen El Arjoun Casablanca 20100</p>
                <p>☎ +212 (5) 22 48 01 10</p>
                <p>✉ contact@hopital-intelligent.ma</p>
              </div>
            </article>
          </section>

          <section className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
            <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-xl font-semibold text-slate-900">{t.quickHub}</h3>
                <input
                  type="search"
                  value={quickQuery}
                  onChange={(event) => setQuickQuery(event.target.value)}
                  placeholder={t.quickHubSearch}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 sm:w-80"
                />
              </div>

              <p className="mt-2 text-sm text-slate-500">{t.quickHubText}</p>

              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
                {quickHubItems.map((item) => (
                  <a
                    key={`${item.title}-${item.href}`}
                    href={item.href}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 transition hover:border-cyan-300 hover:bg-cyan-50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-800">{item.title}</p>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-cyan-700">{item.badge}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.text}</p>
                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-cyan-700">{t.quickHubOpen}</p>
                  </a>
                ))}

                {quickHubItems.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500 sm:col-span-2 xl:col-span-3">
                    {t.quickHubEmpty}
                  </p>
                ) : null}
              </div>
            </article>

            <article className="rounded-3xl border border-rose-200 bg-rose-50 p-6 shadow-sm">
              <h3 className="text-xl font-semibold text-rose-900">{t.complaint}</h3>
              <p className="mt-2 text-sm text-rose-800">{t.complaintText}</p>
              <div className="mt-4 grid gap-2">
                <input type="text" placeholder={t.complaintName} className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-slate-700" />
                <input type="email" placeholder={t.complaintEmail} className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-slate-700" />
                <textarea rows={3} placeholder={t.complaintMessage} className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-slate-700" />
              </div>
              <p className="mt-3 text-xs text-rose-700">{t.complaintHint}</p>
              <button className="mt-4 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700">
                {t.send}
              </button>
            </article>
          </section>

          <section id="contact" className="rounded-3xl border border-cyan-200 bg-cyan-50 p-7 shadow-sm sm:p-9">
            <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
              <div>
                <h3 className="text-2xl font-semibold text-cyan-950">{t.contactTitle}</h3>
                <p className="mt-2 text-sm text-cyan-900/80">{t.contactText}</p>
                <div className="mt-5 space-y-2 text-sm text-slate-700">
                  <p><span className="font-semibold">{t.contactAddressLabel}:</span> 8, Rue Lahcen El Arjoun Casablanca 20100</p>
                  <p><span className="font-semibold">{t.contactPhoneLabel}:</span> <a href="tel:+212522480110" className="text-cyan-800 hover:underline">+212 (5) 22 48 01 10</a></p>
                  <p><span className="font-semibold">{t.contactEmailLabel}:</span> <a href="mailto:contact@hopital-intelligent.ma" className="text-cyan-800 hover:underline">contact@hopital-intelligent.ma</a></p>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-800">{t.supportHub}</h4>
                {t.supportActions.map((action) => (
                  <a key={`${action.title}-${action.href}`} href={action.href} className="block rounded-xl border border-cyan-200 bg-white px-3 py-3 transition hover:border-cyan-400">
                    <p className="text-sm font-semibold text-slate-900">{action.title}</p>
                    <p className="mt-1 text-xs text-slate-600">{action.detail}</p>
                  </a>
                ))}
                <p className="text-xs text-cyan-900/75">{t.supportHint}</p>
              </div>
            </div>
          </section>

          <section className="rounded-3xl bg-[linear-gradient(120deg,_#0f172a_0%,_#155e75_50%,_#1d4ed8_100%)] px-7 py-10 text-center text-slate-100 shadow-xl sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-cyan-300">{t.footerTag}</p>
            <h2 className="mt-3 text-3xl font-bold">{t.footerTitle}</h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300">
              {t.footerText}
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex rounded-2xl bg-cyan-500 px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-cyan-400"
            >
              {t.portal}
            </Link>
          </section>
        </main>
      </div>
      </div>
    </div>
  );
};

export default HomePage;
