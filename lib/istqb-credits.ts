import { NAV_ITEMS } from './navigation';

/**
 * ISTQB シラバスを土台にしたガイドの出典一覧。
 *
 * ISTQB は、著者と ISTQB を出典・著作権者として明記することを条件に、シラバスを記事の土台に
 * 使うことを認めている。`components/SourceCredit.tsx` が該当ページの末尾に表示する。
 * 著者名は各シラバスの Copyright Notice（CTAL-ATT は Acknowledgements）からの転記で、表記も原文に従う。
 */
export interface SourceDocument {
  readonly title: string;
  readonly url: string;
}

export interface SyllabusCredit extends SourceDocument {
  readonly authors: readonly string[];
  /** Copyright Notice に旧版の著者も併記されている場合に true。 */
  readonly hasEarlierAuthors?: boolean;
  readonly japaneseEdition?: SourceDocument;
}

export interface GuideCredit {
  readonly syllabi: readonly SyllabusCredit[];
  /** 設問や解説が公式サンプル試験をもとにしているガイドだけに付ける。 */
  readonly sampleExam?: SourceDocument;
}

const ISTQB_DOWNLOAD = 'https://istqb.org/?sdm_process_download=1&download_id=';
const ISTQB_UPLOADS = 'https://istqb.org/wp-content/uploads';
const ASTQB_DOCUMENTS = 'https://astqb.org/assets/documents';
const JSTQB_UPLOADS = 'https://www.jstqb.jp/wordpress/wp-content/uploads/2026';

const CTFL: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Foundation Level Syllabus (v4.0.1)',
  authors: ['Renzo Cerquozzi', 'Wim Decoutere', 'Klaudia Dussa-Zieger', 'Jean-François Riverin', 'Arnika Hryszko', 'Martin Klonk', 'Michaël Pilaeten', 'Meile Posthuma', 'Stuart Reid', 'Eric Riou du Cosquer', 'Adam Roman', 'Lucjan Stapp', 'Stephanie Ulrich', 'Eshraka Zakaria'],
  hasEarlierAuthors: true,
  url: `${ISTQB_DOWNLOAD}3345`,
  japaneseEdition: { title: 'JSTQB 日本語版（Version 4.0.J02）', url: 'https://jstqb.jp/dl/JSTQB-SyllabusFoundation_VersionV40.J02.pdf' },
};

const CTFL_AT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Foundation Level Extension Agile Tester Syllabus (Version 2014)',
  authors: ['Rex Black', 'Anders Claesson', 'Gerry Coleman', 'Bertrand Cornanguer', 'Istvan Forgacs', 'Alon Linetzki', 'Tilo Linz', 'Leo van der Aalst', 'Marie Walsh', 'Stephan Weber'],
  url: `${ISTQB_UPLOADS}/2024/11/ISTQB-CTFL-AT_Syllabus_v1.0.pdf`,
  japaneseEdition: { title: 'JSTQB 日本語版（Version 2014.J02）', url: `${JSTQB_UPLOADS}/03/JSTQB-SyllabusFoundation-AgileExt_Version2014.J02.pdf` },
};

const CTAL_TAE: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Advanced Level Test Automation Engineering Syllabus (v2.0)',
  authors: ['Andrew Pollner', 'Péter Földházi', 'Patrick Quilter', 'Gergely Ágnecz', 'László Szikszai'],
  hasEarlierAuthors: true,
  url: `${ISTQB_UPLOADS}/2024/11/ISTQB_CTAL-TAE_Syllabus_v2.0.pdf`,
  japaneseEdition: { title: 'JSTQB 日本語版（Version 2.0.J02）', url: `${JSTQB_UPLOADS}/10/JSTQB-Syllabus.Advanced_TAE_VersionV2.0.J02.pdf` },
};

const CTAL_TA: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Advanced Level Test Analyst Syllabus (v4.0)',
  authors: ['Armin Born', 'Filipe Carlos', 'Wim Decoutere', 'István Forgács', 'Matthias Hamburg', 'Attila Kovács', 'Sandy Liu', 'François Martin', 'Stuart Reid', 'Adam Roman', 'Jan Sabak', 'Murian Song', 'Tanja Tremmel', 'Marc-Florian Wendland', 'Tao Xian Feng'],
  hasEarlierAuthors: true,
  url: `${ISTQB_DOWNLOAD}5745`,
  japaneseEdition: { title: 'JSTQB 日本語版（Version 4.0.J01）', url: `${JSTQB_UPLOADS}/06/JSTQB-Syllabus.Advanced_TA_VersionV4.0.J01.pdf` },
};

const CTAL_TM: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Advanced Level Test Management Syllabus (v3.0)',
  authors: ['Horst Pohlmann', 'Tauhida Parveen', 'Francis Fenner', 'Laura Albert', 'Matthias Hamburg', 'Maud Schlich', 'Tanja Tremmel', 'Ralf Bongard', 'Erik van Veenendaal', 'Jan Giessen', 'Bernd Freimut', 'Andreas Neumeister', 'Georg Sehl', 'Rabi Arabi', 'Therese Kuhfuß', 'Ecaterina Irina Manole', 'Veronica Belcher', 'Kenji Onishi', 'Pushparajan Balasubramanian', 'Meile Postuma', 'Miroslav Renda'],
  hasEarlierAuthors: true,
  url: `${ISTQB_UPLOADS}/2026/08/ISTQB_CTAL-TM_Syllabus_v3.0.pdf`,
  japaneseEdition: { title: 'JSTQB 日本語版（Version 3.0.J04）', url: `${JSTQB_UPLOADS}/06/JSTQB-Syllabus.Advanced_TM_VersionV3.0.J04.pdf` },
};

const CTAL_TTA: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Advanced Level Technical Test Analyst Syllabus (v4.0)',
  authors: ['Adam Roman', 'Armin Born', 'Christian Graf', 'Stuart Reid'],
  hasEarlierAuthors: true,
  url: `${ASTQB_DOCUMENTS}/ISTQB_CTAL-TTA_Syllabus_v4.0.pdf`,
};

const CTAL_ATT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Advanced Level Agile Technical Tester Syllabus (v1.1)',
  authors: ['Leo van der Aalst', 'Renzo Cerquozzi', 'Bertrand Cornanguer', 'István Forgács', 'Jani Haukinen', 'Noam Kfir', 'Sammy Kolluru', 'Alon Linetzki', 'Tilo Linz', 'Michaël Pilaeten', 'Marie Walsh'],
  url: `${ISTQB_DOWNLOAD}3658`,
};

const CT_ATLAS: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Agile Test Leadership at Scale Syllabus (v2.0)',
  authors: ['Mette Bruhn-Pedersen', 'Michael Heller', 'Ilia Kulakov', 'Thomas Harms', 'Georg Sehl', 'Samuel Ouko', 'Line Ebdrup'],
  hasEarlierAuthors: true,
  url: `${ISTQB_DOWNLOAD}3532`,
};

const CT_AI: SyllabusCredit = {
  title: 'ISTQB® Certified Tester AI Testing Syllabus (v1.0)',
  authors: ['Klaudia Dussa-Zieger', 'Werner Henschelchen', 'Vipul Kocher', 'Qin Liu', 'Stuart Reid', 'Kyle Siemens', 'Adam Leon Smith'],
  url: `${ASTQB_DOCUMENTS}/ISTQB_CT-AI_Syllabus_v1.0.pdf`,
};

const CT_GENAI: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Testing with Generative AI Syllabus (v1.0 / v1.1)',
  authors: ['Abbas Ahmad', 'Gualtiero Bazzana', 'Alessandro Collino', 'Olivier Denoo', 'Bruno Legeard'],
  url: `${ISTQB_DOWNLOAD}6295`,
  japaneseEdition: { title: 'JSTQB 日本語版（Version 1.0.J01）', url: `${JSTQB_UPLOADS}/10/JSTQB-Syllabus.Foundation_CT-GenAI_Version1.0.J01.pdf` },
};

const CT_MBT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Model-Based Testing Syllabus (v1.1)',
  authors: ['Bruno Legeard', 'Abbas Ahmad', 'Anne Kramer'],
  hasEarlierAuthors: true,
  url: `${ISTQB_DOWNLOAD}3562`,
};

const CT_AUT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Automotive Software Tester Syllabus (v2.1.1)',
  authors: ['Ralf Bongard', 'Klaudia Dussa-Zieger', 'Matthias Friedrich', 'Thorsten Geiselhart', 'Horst Pohlmann', 'Ralf Reißing', 'Alexander Schulz'],
  hasEarlierAuthors: true,
  url: `${ISTQB_DOWNLOAD}3615`,
};

const CT_ACT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Acceptance Testing Syllabus (Version 2019)',
  authors: ['Bruno Legeard', 'Olivier Denoo', 'Debbie Friedenberg', 'Anne Kramer', 'Karolina Zmitrowicz'],
  url: `${ISTQB_DOWNLOAD}3585`,
};

const CT_MAT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Mobile Application Testing Syllabus (Version 2019)',
  authors: ['Vipul Kocher', 'Piotr Wicherski', 'José Díaz', 'Matthias Hamburg', 'Eran Kinsbruner', 'Björn Lemke', 'Samuel Ouko', 'Ralf Pichler', 'Nils Röttger', 'Yaron Tsubery'],
  hasEarlierAuthors: true,
  url: `${ISTQB_DOWNLOAD}3551`,
};

const CT_SEC: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Advanced Level Security Tester Syllabus (Version 2016)',
  authors: ['Mike Smith', 'Randall Rice', 'Tarun Banga', 'Taz Daughtrey', 'Frans Dijkman', 'Stefan Karsch', 'Satoshi Masuda', 'Raine Moilanen', 'Joel Oliveira', 'Alain Ribault', 'Ian Ross', 'Kwangik Seo', 'Dave van Stein', 'Nor Adnan Yahaya', 'Wenqiang Zheng'],
  url: `${ISTQB_DOWNLOAD}3599`,
};

const CT_STE: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Security Test Engineer Syllabus (v1.0.1)',
  authors: ['Frank Simon', 'Alain Ribault', 'Gabriel Firmino Barjollo', 'Michael Pott', 'Beata Karpinska', 'Maria Kispal', 'Frans Dijkman'],
  url: `${ISTQB_DOWNLOAD}5103`,
};

const CT_GAME: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Game Testing Syllabus (v1.0.1)',
  authors: ['Andrey Konushin', 'Alexander Alexandrov', 'Evgeny Glushkin', 'Dmitriy Karasev', 'Elena Karaseva', 'Elizaveta Kruchinina', 'Vadim Lukovaty', 'Dmitry Melishev', 'Maxim Nikolaev', 'Alexander Prokhorov', 'Anton Savvateev', 'Ayrat Sayfullov', 'Pavel Sharikov', 'Kirill Shevelev', 'Artyom Stukalov', 'Nikita Sysuev', 'Tatiana Tepaeva', 'Alexander Torgovkin', 'Margarita Trofimova', 'Yaroslav Vereshchagin', 'Svetlana Yushina', 'Lyubov Zhuravleva'],
  url: `${ASTQB_DOCUMENTS}/ISTQB_CT_GaMe_Syllabus_v1.0.1.pdf`,
};

const CT_TAS: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Test Automation Strategy Syllabus (v1.0)',
  authors: ['Andrew Pollner', 'Péter Földházi', 'Patrick Quilter', 'Gergely Ágnecz', 'László Szikszai'],
  url: `${ISTQB_DOWNLOAD}3571`,
};

const CT_PT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Performance Testing Syllabus (Version 2018)',
  authors: ['Graham Bath', 'Rex Black', 'Alexander Podelko', 'Andrew Pollner', 'Randy Rice'],
  url: `${ISTQB_DOWNLOAD}3591`,
};

const CT_UT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Usability Testing Syllabus (Version 2018)',
  authors: ['Graham Bath', 'Judy McKay', 'Gerry Coleman', 'Patrick Duisters', 'Leanne Howard', 'Beata Karpinska', 'Qin Liu', 'Alfonsina Morgavi', 'Ingvar Nordström', "Tal Pe'er", 'Robert Treffny', 'Erik van Veenendaal', 'Stenio Viveiros', 'Marie Walsh', 'Koray Yitmen'],
  url: `${ISTQB_DOWNLOAD}3607`,
};

const CT_GT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Gambling Industry Tester Syllabus (Version 2019)',
  authors: ['Gary Mogyorodi', 'Linda Lemieux', 'Filipe Nuno Carlos', 'Amanda Logue', 'Francisca Cano Ortiz', 'Paul Weymouth'],
  url: `${ISTQB_DOWNLOAD}3632`,
};

const CT_FT: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Finance Testing Syllabus (v1.0)',
  authors: ['Nishan Portoyan', 'Adam Roman', 'Ilia Kulakov', 'Julija Jankeviciene', 'Mantas Aniulis', 'Patricia McQuaid', 'Pavel Sharikov', 'Raunak Maskay', 'Renzo Cerquozzi', 'Webstar Ongaki', 'Mitko Mitev', 'Baris Sarialioglu'],
  url: `${ISTQB_UPLOADS}/2026/05/ISTQB-CT-FT-Syllabus-Release-v1.0.pdf`,
};

const CTEL_ITP: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Expert Level Improving the Testing Process Syllabus (Version 2011)',
  authors: ['Erik van Veenendaal', 'Graham Bath', 'Isabel Evans'],
  url: `${ISTQB_UPLOADS}/2024/11/ISTQB-CTEL-ITP_Syllabus_v1.0_2011.pdf`,
};

const CTEL_TM: SyllabusCredit = {
  title: 'ISTQB® Certified Tester Expert Level Test Management Syllabus (Version 2011)',
  authors: ['Graham Bath', 'Rex Black', 'Debra Friedenberg', 'Kenji Onishi', 'Marcel Kwakernaak', 'Martin Klonk', 'Judy McKay', 'Gary Mogyorodi', 'Erik van Veenendaal'],
  url: `${ISTQB_UPLOADS}/2024/11/ISTQB-CTEL-TM_Syllabus_v1.0_2011.pdf`,
};

/** 資格ガイドは slug の接頭辞で引く。前方一致のため、狭い接頭辞を先に置く。 */
const SYLLABUS_BY_PREFIX: ReadonlyArray<readonly [prefix: string, syllabus: SyllabusCredit]> = [
  ['/istqb-ctfl-at-', CTFL_AT],
  ['/istqb-ctfl-', CTFL],
  ['/istqb-ctal-tae-', CTAL_TAE],
  ['/istqb-ctal-ta-', CTAL_TA],
  ['/istqb-ctal-tm-', CTAL_TM],
  ['/istqb-ctal-tta-', CTAL_TTA],
  ['/istqb-ctal-att-', CTAL_ATT],
  ['/istqb-ctal-atlas-', CT_ATLAS],
  ['/istqb-ct-ai-', CT_AI],
  ['/istqb-ct-genai-', CT_GENAI],
  ['/istqb-ct-mbt-', CT_MBT],
  ['/istqb-ct-aut-', CT_AUT],
  ['/istqb-ct-act-', CT_ACT],
  ['/istqb-ct-mat-', CT_MAT],
  ['/istqb-ct-sec-', CT_SEC],
  ['/istqb-ct-ste-', CT_STE],
  ['/istqb-ct-game-', CT_GAME],
  ['/istqb-ct-tas-', CT_TAS],
  ['/istqb-ct-pt-', CT_PT],
  ['/istqb-ct-ut-', CT_UT],
  ['/istqb-ct-gt-', CT_GT],
  ['/istqb-ct-ft-', CT_FT],
  ['/istqb-ctel-itp-', CTEL_ITP],
  ['/istqb-ctel-tm-', CTEL_TM],
];

/** 基礎カテゴリのうち、シラバスに準拠して書かれたガイド。 */
const SYLLABI_BY_FOUNDATION_GUIDE: Readonly<Record<string, readonly SyllabusCredit[]>> = {
  '/modern-software-testing-complete-guide-2025': [CTFL],
  '/software-testing-methodologies-guide': [CTFL],
  '/ai-test-guide': [CT_AI, CT_GENAI],
  '/unit-testing-guide': [CTFL],
  '/integration-functional-testing-guide': [CTFL],
  '/integration-system-testing-guide': [CTFL],
  '/e2e-testing-guide': [CTFL],
  '/acceptance-testing-guide': [CTFL],
  '/bdd-testing-guide': [CTFL],
};

const CTAL_TA_SAMPLE_EXAM: SourceDocument = { title: 'CTAL-TA Sample Exam (v4.1)', url: `${ISTQB_DOWNLOAD}5749` };

const SAMPLE_EXAM_BY_GUIDE: Readonly<Record<string, SourceDocument>> = {
  '/istqb-ctal-ta-chapter4-quality-characteristics': CTAL_TA_SAMPLE_EXAM,
  '/istqb-ctal-ta-chapter5-defect-prevention': CTAL_TA_SAMPLE_EXAM,
  '/istqb-ct-mat-complete-guide': { title: 'CT-MAT Sample Exam A (v1.3)', url: `${ISTQB_DOWNLOAD}3553` },
  '/istqb-ct-gt-complete-guide': { title: 'CT-GT Sample Exam A (v1.0.1)', url: `${ISTQB_DOWNLOAD}3633` },
};

/**
 * パスに対応するシラバスの出典を返す。
 *
 * 404 ページにも出典が出ないよう、表示対象のガイドとして登録されているパスだけを対象にする。
 *
 * @param pathname - 現在のルート
 * @param visibleItems - 表示対象のガイド。既定は公開範囲を反映した `NAV_ITEMS`
 * @returns 出典。シラバスを土台にしていないページでは `undefined`
 */
export function findSyllabusCredit(
  pathname: string,
  visibleItems: readonly { readonly href: string }[] = NAV_ITEMS,
): GuideCredit | undefined {
  if (!visibleItems.some((item) => item.href === pathname)) return undefined;
  const byPrefix = SYLLABUS_BY_PREFIX.find(([prefix]) => pathname.startsWith(prefix))?.[1];
  const syllabi = byPrefix ? [byPrefix] : SYLLABI_BY_FOUNDATION_GUIDE[pathname];
  if (!syllabi) return undefined;
  const sampleExam = SAMPLE_EXAM_BY_GUIDE[pathname];
  return sampleExam ? { syllabi, sampleExam } : { syllabi };
}
