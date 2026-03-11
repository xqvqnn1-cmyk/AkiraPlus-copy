import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

const translations: Record<string, Record<string, string>> = {
  en: {
    home: "Home", browse: "Browse", schedule: "Schedule", myList: "My List",
    signIn: "Sign In", signOut: "Sign Out", settings: "Settings", search: "Search",
    searchAnime: "Search anime...", popular: "Popular", newReleases: "New Releases",
    completedSeries: "Completed Series", viewAll: "View All", watchNow: "Watch Now",
    startWatching: "Start Watching", details: "Details", featured: "Featured",
    watchAgain: "Watch Again", continueWatching: "Continue Watching",
    profile: "Profile", username: "Username", bio: "Bio", saveChanges: "Save Changes",
    watchHistory: "Watch History", clearAllHistory: "Clear All History",
    language: "Language", dangerZone: "Danger Zone", deleteAccount: "Delete Account",
    noResults: "No results found", loading: "Loading...", admin: "Admin",
    premium: "Premium", episodes: "Episodes", comments: "Comments",
    addComment: "Add a comment...", send: "Send", reply: "Reply",
    lightMode: "Light Mode", darkMode: "Dark Mode",
  },
  ja: {
    home: "ホーム", browse: "閲覧", schedule: "スケジュール", myList: "マイリスト",
    signIn: "ログイン", signOut: "ログアウト", settings: "設定", search: "検索",
    searchAnime: "アニメを検索...", popular: "人気", newReleases: "新作",
    completedSeries: "完結シリーズ", viewAll: "すべて見る", watchNow: "今すぐ見る",
    startWatching: "視聴を開始", details: "詳細", featured: "注目",
    watchAgain: "もう一度見る", continueWatching: "続きを見る",
    profile: "プロフィール", username: "ユーザー名", bio: "自己紹介", saveChanges: "変更を保存",
    watchHistory: "視聴履歴", clearAllHistory: "すべての履歴を消去",
    language: "言語", dangerZone: "危険ゾーン", deleteAccount: "アカウントを削除",
    noResults: "結果が見つかりません", loading: "読み込み中...", admin: "管理者",
    premium: "プレミアム", episodes: "エピソード", comments: "コメント",
    addComment: "コメントを追加...", send: "送信", reply: "返信",
    lightMode: "ライトモード", darkMode: "ダークモード",
  },
  es: {
    home: "Inicio", browse: "Explorar", schedule: "Horario", myList: "Mi Lista",
    signIn: "Iniciar Sesión", signOut: "Cerrar Sesión", settings: "Configuración", search: "Buscar",
    searchAnime: "Buscar anime...", popular: "Popular", newReleases: "Nuevos Lanzamientos",
    completedSeries: "Series Completas", viewAll: "Ver Todo", watchNow: "Ver Ahora",
    startWatching: "Empezar a Ver", details: "Detalles", featured: "Destacado",
    watchAgain: "Ver de Nuevo", continueWatching: "Continuar Viendo",
    profile: "Perfil", username: "Usuario", bio: "Biografía", saveChanges: "Guardar Cambios",
    watchHistory: "Historial", clearAllHistory: "Borrar Todo el Historial",
    language: "Idioma", dangerZone: "Zona Peligrosa", deleteAccount: "Eliminar Cuenta",
    noResults: "Sin resultados", loading: "Cargando...", admin: "Admin",
    premium: "Premium", episodes: "Episodios", comments: "Comentarios",
    addComment: "Añadir comentario...", send: "Enviar", reply: "Responder",
    lightMode: "Modo Claro", darkMode: "Modo Oscuro",
  },
  fr: {
    home: "Accueil", browse: "Parcourir", schedule: "Programme", myList: "Ma Liste",
    signIn: "Connexion", signOut: "Déconnexion", settings: "Paramètres", search: "Rechercher",
    searchAnime: "Rechercher un anime...", popular: "Populaire", newReleases: "Nouveautés",
    completedSeries: "Séries Terminées", viewAll: "Voir Tout", watchNow: "Regarder",
    startWatching: "Commencer", details: "Détails", featured: "En Vedette",
    watchAgain: "Revoir", continueWatching: "Continuer",
    profile: "Profil", username: "Nom d'utilisateur", bio: "Bio", saveChanges: "Sauvegarder",
    watchHistory: "Historique", clearAllHistory: "Effacer l'Historique",
    language: "Langue", dangerZone: "Zone Dangereuse", deleteAccount: "Supprimer le Compte",
    noResults: "Aucun résultat", loading: "Chargement...", admin: "Admin",
    premium: "Premium", episodes: "Épisodes", comments: "Commentaires",
    addComment: "Ajouter un commentaire...", send: "Envoyer", reply: "Répondre",
    lightMode: "Mode Clair", darkMode: "Mode Sombre",
  },
  de: {
    home: "Startseite", browse: "Durchsuchen", schedule: "Zeitplan", myList: "Meine Liste",
    signIn: "Anmelden", signOut: "Abmelden", settings: "Einstellungen", search: "Suchen",
    searchAnime: "Anime suchen...", popular: "Beliebt", newReleases: "Neuerscheinungen",
    completedSeries: "Abgeschlossene Serien", viewAll: "Alle Anzeigen", watchNow: "Jetzt Ansehen",
    startWatching: "Starten", details: "Details", featured: "Empfohlen",
    watchAgain: "Nochmal Ansehen", continueWatching: "Weiterschauen",
    profile: "Profil", username: "Benutzername", bio: "Bio", saveChanges: "Speichern",
    watchHistory: "Verlauf", clearAllHistory: "Verlauf Löschen",
    language: "Sprache", dangerZone: "Gefahrenzone", deleteAccount: "Konto Löschen",
    noResults: "Keine Ergebnisse", loading: "Laden...", admin: "Admin",
    premium: "Premium", episodes: "Episoden", comments: "Kommentare",
    addComment: "Kommentar hinzufügen...", send: "Senden", reply: "Antworten",
    lightMode: "Heller Modus", darkMode: "Dunkler Modus",
  },
  pt: {
    home: "Início", browse: "Explorar", schedule: "Agenda", myList: "Minha Lista",
    signIn: "Entrar", signOut: "Sair", settings: "Configurações", search: "Buscar",
    searchAnime: "Buscar anime...", popular: "Popular", newReleases: "Lançamentos",
    completedSeries: "Séries Completas", viewAll: "Ver Tudo", watchNow: "Assistir Agora",
    startWatching: "Começar a Assistir", details: "Detalhes", featured: "Destaque",
    watchAgain: "Assistir Novamente", continueWatching: "Continuar Assistindo",
    profile: "Perfil", username: "Usuário", bio: "Bio", saveChanges: "Salvar",
    watchHistory: "Histórico", clearAllHistory: "Limpar Histórico",
    language: "Idioma", dangerZone: "Zona de Perigo", deleteAccount: "Excluir Conta",
    noResults: "Sem resultados", loading: "Carregando...", admin: "Admin",
    premium: "Premium", episodes: "Episódios", comments: "Comentários",
    addComment: "Adicionar comentário...", send: "Enviar", reply: "Responder",
    lightMode: "Modo Claro", darkMode: "Modo Escuro",
  },
  ko: {
    home: "홈", browse: "탐색", schedule: "일정", myList: "내 목록",
    signIn: "로그인", signOut: "로그아웃", settings: "설정", search: "검색",
    searchAnime: "애니메이션 검색...", popular: "인기", newReleases: "신작",
    completedSeries: "완결 시리즈", viewAll: "모두 보기", watchNow: "지금 보기",
    startWatching: "시청 시작", details: "상세", featured: "추천",
    watchAgain: "다시 보기", continueWatching: "이어 보기",
    profile: "프로필", username: "사용자명", bio: "소개", saveChanges: "저장",
    watchHistory: "시청 기록", clearAllHistory: "기록 삭제",
    language: "언어", dangerZone: "위험 구역", deleteAccount: "계정 삭제",
    noResults: "결과 없음", loading: "로딩 중...", admin: "관리자",
    premium: "프리미엄", episodes: "에피소드", comments: "댓글",
    addComment: "댓글 추가...", send: "전송", reply: "답글",
    lightMode: "라이트 모드", darkMode: "다크 모드",
  },
  zh: {
    home: "首页", browse: "浏览", schedule: "时间表", myList: "我的列表",
    signIn: "登录", signOut: "退出", settings: "设置", search: "搜索",
    searchAnime: "搜索动漫...", popular: "热门", newReleases: "新番",
    completedSeries: "完结动漫", viewAll: "查看全部", watchNow: "立即观看",
    startWatching: "开始观看", details: "详情", featured: "推荐",
    watchAgain: "重新观看", continueWatching: "继续观看",
    profile: "个人资料", username: "用户名", bio: "简介", saveChanges: "保存更改",
    watchHistory: "观看历史", clearAllHistory: "清除历史",
    language: "语言", dangerZone: "危险区域", deleteAccount: "删除账户",
    noResults: "没有结果", loading: "加载中...", admin: "管理员",
    premium: "高级版", episodes: "剧集", comments: "评论",
    addComment: "添加评论...", send: "发送", reply: "回复",
    lightMode: "浅色模式", darkMode: "深色模式",
  },
  ar: {
    home: "الرئيسية", browse: "تصفح", schedule: "الجدول", myList: "قائمتي",
    signIn: "تسجيل الدخول", signOut: "تسجيل الخروج", settings: "الإعدادات", search: "بحث",
    searchAnime: "ابحث عن أنمي...", popular: "الأكثر شعبية", newReleases: "إصدارات جديدة",
    completedSeries: "مسلسلات مكتملة", viewAll: "عرض الكل", watchNow: "شاهد الآن",
    startWatching: "ابدأ المشاهدة", details: "التفاصيل", featured: "مميز",
    watchAgain: "شاهد مرة أخرى", continueWatching: "متابعة المشاهدة",
    profile: "الملف الشخصي", username: "اسم المستخدم", bio: "نبذة", saveChanges: "حفظ التغييرات",
    watchHistory: "سجل المشاهدة", clearAllHistory: "مسح السجل",
    language: "اللغة", dangerZone: "منطقة الخطر", deleteAccount: "حذف الحساب",
    noResults: "لا توجد نتائج", loading: "جار التحميل...", admin: "المسؤول",
    premium: "بريميوم", episodes: "حلقات", comments: "تعليقات",
    addComment: "أضف تعليقاً...", send: "إرسال", reply: "رد",
    lightMode: "الوضع الفاتح", darkMode: "الوضع الداكن",
  },
  hi: {
    home: "होम", browse: "ब्राउज़", schedule: "शेड्यूल", myList: "मेरी सूची",
    signIn: "साइन इन", signOut: "साइन आउट", settings: "सेटिंग्स", search: "खोजें",
    searchAnime: "एनीमे खोजें...", popular: "लोकप्रिय", newReleases: "नई रिलीज़",
    completedSeries: "पूर्ण श्रृंखला", viewAll: "सभी देखें", watchNow: "अभी देखें",
    startWatching: "देखना शुरू करें", details: "विवरण", featured: "फ़ीचर्ड",
    watchAgain: "फिर से देखें", continueWatching: "देखना जारी रखें",
    profile: "प्रोफ़ाइल", username: "उपयोगकर्ता नाम", bio: "बायो", saveChanges: "बदलाव सहेजें",
    watchHistory: "देखने का इतिहास", clearAllHistory: "सारा इतिहास मिटाएं",
    language: "भाषा", dangerZone: "खतरनाक क्षेत्र", deleteAccount: "खाता हटाएं",
    noResults: "कोई परिणाम नहीं", loading: "लोड हो रहा है...", admin: "व्यवस्थापक",
    premium: "प्रीमियम", episodes: "एपिसोड", comments: "टिप्पणियां",
    addComment: "टिप्पणी जोड़ें...", send: "भेजें", reply: "उत्तर",
    lightMode: "लाइट मोड", darkMode: "डार्क मोड",
  },
};

type I18nContextType = {
  t: (key: string) => string;
  lang: string;
  setLang: (lang: string) => void;
};

const I18nContext = createContext<I18nContextType>({
  t: (key) => key,
  lang: "en",
  setLang: () => {},
});

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState(() => localStorage.getItem("preferred_language") || "en");

  const setLang = useCallback((l: string) => {
    setLangState(l);
    localStorage.setItem("preferred_language", l);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    if (lang === "ar") {
      document.documentElement.dir = "rtl";
    } else {
      document.documentElement.dir = "ltr";
    }
  }, [lang]);

  const t = useCallback((key: string): string => {
    return translations[lang]?.[key] || translations.en[key] || key;
  }, [lang]);

  return (
    <I18nContext.Provider value={{ t, lang, setLang }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => useContext(I18nContext);
