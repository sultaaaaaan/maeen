"""يضيف ترشيحات مشاركي ملتقى أهل الحديث (أرشيفه في المكتبة الشاملة الحديثة al-maktaba.org).
المواضيع محفوظة في sources/tabaat/archive/ahl-hadith/threads.json، ومقسّمة مشاركاتٍ في posts.json.
كل سطر أدناه يشير إلى مشاركة برقمها في posts.json، ويُتحقق آليًا أن القائل وعبارة الترشيح فيها.
القواعد: يُحسب كل مشارك مرة واحدة للطبعة؛ لا يُحسب إلا ترشيح صريح أو نقد صريح؛ ما ينقله مشارك عن شيخ
يُحسب للشيخ (ويُتجاوز إن كان الشيخ محسوبًا من مصدر آخر)؛ ما يخص شرح الكتاب لا متنه لا يُحسب.
"""
import json
OUT = 'content/projects/tabaat/editions.json'
POSTS = json.load(open('sources/tabaat/archive/ahl-hadith/posts.json', encoding='utf-8'))
SRC = {'id': 'ahl-hadith', 'title': 'أرشيف ملتقى أهل الحديث', 'site': 'ملتقى أهل الحديث (المكتبة الشاملة الحديثة)',
       'url': 'https://al-maktaba.org/book/31617', 'archived': '2026-12-13', 'file': 'sources/tabaat/archive/ahl-hadith/threads.json'}

# الطبعات الجديدة التي لم ترد في المصادر السابقة: (كتاب، معرّف) → (وصف، المحقق، الناشر)
NEW = {
 ('b01', 'ashraf-shami'): ('تحقيق أشرف عبدالمقصود، مكتبة الشامي بالإسكندرية (بتعليقات ابن باز وياسر برهامي)', 'أشرف عبدالمقصود', 'مكتبة الشامي'),
 ('b01', 'shaya-sumaii'): ('تحقيق الشايع، دار الصميعي', 'الشايع', 'دار الصميعي'),
 ('b08', 'ibnhazm-binbaz'): ('طبعة دار ابن حزم مع تعليقات الشيخ ابن باز', None, 'دار ابن حزم'),
 ('b12', 'athar'): ('طبعة دار الآثار (٧ مجلدات)', None, 'دار الآثار'),
 ('b12', 'banna'): ('تحقيق محمد إبراهيم البنا', 'محمد إبراهيم البنا', None),
 ('b12', 'huwaini-jawzi'): ('تحقيق الحويني، دار ابن الجوزي', 'الحويني', 'دار ابن الجوزي'),
 ('b12', 'mahdi'): ('تحقيق عبدالرزاق المهدي، دار الكتاب العربي', 'عبدالرزاق المهدي', 'دار الكتاب العربي'),
 ('b12', 'rayyan'): ('طبعة الريان', None, 'مؤسسة الريان'),
 ('b12', 'awlad-shaykh-new'): ('الطبعة الجديدة لمكتبة أولاد الشيخ', None, 'مكتبة أولاد الشيخ'),
 ('b15', 'faqi'): ('طبعة الشيخ حامد الفقي', 'حامد الفقي', None),
 ('b15', 'binbaz-imtiyaz'): ('حاشية الشيخ ابن باز على البلوغ، الطبعة الثانية، دار الامتياز', None, 'دار الامتياز'),
 ('b15', 'sababiti'): ('تحقيق عصام الدين السبابطي، دار الحديث بالقاهرة', 'عصام الدين السبابطي', 'دار الحديث'),
 ('b15', 'kutbi'): ('طبعة الشيخ محمد أمين الكتبي', 'محمد أمين الكتبي', None),
 ('b15', 'radwan'): ('طبعة رضوان محمد رضوان', 'رضوان محمد رضوان', None),
 ('b15', 'hizam'): ('تحقيق محمد بن حزام، مكتبة ابن تيمية باليمن', 'محمد بن حزام', 'مكتبة ابن تيمية'),
 ('b15', 'halabi'): ('طبعة مصطفى البابي الحلبي بمصر', None, 'مصطفى البابي الحلبي'),
 ('b20', 'fawzan'): ('المتن المحقق مع شرح الشيخ عبدالله الفوزان', 'عبدالله الفوزان', None),
 ('b21', 'shaaban'): ('طبعة الشيخ شعبان إسماعيل', 'شعبان إسماعيل', None),
 ('b24', 'faryabi'): ('طبعة الشيخ نظر الفاريابي', 'نظر الفاريابي', None),
 ('b24', 'eid'): ('طبعة الشيخ سلطان العيد', 'سلطان العيد', None),
 ('b27', 'manar-fikr'): ('طبعة دار الفكر القديمة، المصوّرة عن طبعة محمد رشيد رضا', None, 'دار الفكر'),
 ('b28', 'turki-hajr'): ('مع المقنع والشرح الكبير، بإشراف عبدالله التركي، دار هجر', 'عبدالله التركي', 'دار هجر'),
 ('b28', 'faqi'): ('طبعة الشيخ حامد الفقي (صوّرتها دار إحياء التراث العربي)', 'حامد الفقي', None),
 ('b32', 'old-egypt'): ('الطبعة المصرية القديمة (صوّرتها دار المعرفة)', None, None),
 ('b32', 'ilmiyya'): ('طبعة دار الكتب العلمية', None, 'دار الكتب العلمية'),
 ('b33', 'halabi'): ('طبعة الحلبي', None, 'مصطفى البابي الحلبي'),
 ('b33', 'madar'): ('طبعة دار المدار الإسلامي، بإشراف الطاهر أحمد الزاوي', None, 'دار المدار الإسلامي'),
 ('b33', 'hattab'): ('المتن المطبوع أعلى شرح الحطاب مع حاشية المواق، دار الكتب العلمية', None, 'دار الكتب العلمية'),
 ('b36', 'faruq'): ('طبعة دار الفاروق', None, 'دار الفاروق'),
 ('b36', 'turki-hajr'): ('ضمن موسوعة شروح الموطأ، تحقيق التركي، دار هجر', 'عبدالله التركي', 'دار هجر'),
 ('b36', 'morocco'): ('طبعة وزارة الأوقاف المغربية', None, 'وزارة الأوقاف المغربية'),
 ('b40', 'ilmiyya'): ('تحقيق علي معوض وعادل عبدالموجود، دار الكتب العلمية', 'علي معوض، عادل عبدالموجود', 'دار الكتب العلمية'),
 ('b43', 'nabhan'): ('تحقيق حايف النبهان', 'حايف النبهان', None),
 ('b44', 'asriyya'): ('طبعة المكتبة العصرية', None, 'المكتبة العصرية'),
 ('b44', 'fadila'): ('طبعة دار الفضيلة', None, 'دار الفضيلة'),
 ('b44', 'khatib-uruba'): ('طبعة الخطيب، دار العروبة', None, 'دار العروبة'),
 ('b44', 'mustaqbal'): ('طبعة دار المستقبل ودار الإمام مالك', None, 'دار المستقبل، دار الإمام مالك'),
 ('b47', 'muhyiddin'): ('تحقيق محمد محيي الدين عبدالحميد', 'محمد محيي الدين عبدالحميد', None),
 ('b47', 'muhyiddin-saada'): ('تحقيق محيي الدين عبدالحميد، مطبعة السعادة والمكتبة التجارية الكبرى', 'محمد محيي الدين عبدالحميد', 'مطبعة السعادة، المكتبة التجارية الكبرى'),
 ('b47', 'muhyiddin-asriyya'): ('تحقيق محيي الدين عبدالحميد، المكتبة العصرية', 'محمد محيي الدين عبدالحميد', 'المكتبة العصرية'),
 ('b47', 'maahid'): ('طبعة المعاهد العلمية (جامعة الإمام)', None, 'جامعة الإمام محمد بن سعود'),
 ('b51', 'hilali-jawzi'): ('تحقيق سليم الهلالي، دار ابن الجوزي', 'سليم الهلالي', 'دار ابن الجوزي'),
 ('b51', 'abunur'): ('تحقيق محمد الأحمدي أبو النور (وزارة الأوقاف المصرية)', 'محمد الأحمدي أبو النور', None),
 ('b51', 'safa'): ('طبعة مكتبة الصفا، تحقيق وليد سلامة', 'وليد سلامة', 'مكتبة الصفا'),
 ('b52', 'fikr'): ('طبعة دار الفكر (بيروت)، تحقيق عمر العمروي، كاملة بالجزء المفقود', 'عمر بن غرامة العمروي', 'دار الفكر'),
 ('b52', 'ilmiyya'): ('طبعة دار الكتب العلمية', None, 'دار الكتب العلمية'),
 ('b52', 'tawfiqiyya'): ('طبعة المكتبة التوفيقية', None, 'المكتبة التوفيقية'),
 ('b52', 'hadith'): ('طبعة دار الحديث', None, 'دار الحديث'),
 ('b53', 'muniriyya'): ('طبعة إدارة الطباعة المنيرية', None, 'إدارة الطباعة المنيرية'),
 ('b53', 'salafiyya'): ('طبعة المكتبة السلفية', None, 'المكتبة السلفية'),
 ('b54', 'alam-fawaid'): ('تحقيق محمد أجمل الإصلاحي، دار عالم الفوائد', 'محمد أجمل الإصلاحي', 'دار عالم الفوائد'),
 ('b54', 'ali-hasan'): ('تحقيق علي حسن عبدالحميد', 'علي حسن عبدالحميد', None),
 ('b56', 'wafa'): ('طبعة دار الوفاء، بتحقيق أنور الباز', 'أنور الباز', 'دار الوفاء'),
}
# (كتاب، طبعة، موقف، رقم المشاركة، القائل كما يُحسب، عبارة من المشاركة للتحقق)
OPS = [
 ('b01', 'ashraf-shami', 'recommend', 322, None, 'مكتبة الشامي'),
 ('b01', 'shaya-sumaii', 'recommend', 841, None, 'الصميعي بتحقيق الأخ الشايع'),
 ('b02', 'ashraf-adwa', 'recommend', 298, 'الشيخ عبدالكريم الخضير', 'أضواء السلف'),
 ('b02', 'ashraf-adwa', 'recommend', 1495, None, 'أشرف عبد المقصود'),
 ('b08', 'ibnhazm-binbaz', 'recommend', 684, None, 'دار ابن حزم مع تعليقات الشيخ ابن باز'),
 ('b12', 'salama-tayba', 'recommend', 14, None, 'دار طيبة تحقيق سامي السلامة'),
 ('b12', 'salama-tayba', 'recommend', 453, None, 'طبعة دار طيبة بتحقيق السلامة'),
 ('b12', 'salama-tayba', 'recommend', 642, None, 'طبعة طيبة'),
 ('b12', 'salama-tayba', 'recommend', 865, None, 'وهي طبعة جيدة'),
 ('b12', 'athar', 'recommend', 16, None, 'دار الآثار'),
 ('b12', 'awlad-shaykh', 'recommend', 18, None, 'تخريجاتها طيبة'),
 ('b12', 'awlad-shaykh', 'recommend', 381, None, 'هي أفضل طبعة'),
 ('b12', 'awlad-shaykh', 'recommend', 379, None, 'طبعة أراها جيدة'),
 ('b12', 'awlad-shaykh', 'recommend', 760, None, 'أفضل الطبعات إلى الآن'),
 ('b12', 'awlad-shaykh', 'recommend', 865, None, 'إن وجدت الأولى فعليك بها'),
 ('b12', 'awlad-shaykh', 'recommend', 190, None, 'ثم طبعة اولاد الشيخ'),
 ('b12', 'awlad-shaykh', 'recommend', 530, None, 'تعتبر أفضل الطبعات'),
 ('b12', 'awlad-shaykh', 'recommend', 1336, None, 'والقديمة أفضل'),
 ('b12', 'banna', 'recommend', 450, None, 'محمد ابراهيم البنا'),
 ('b12', 'huwaini-jawzi', 'recommend', 491, 'الشيخ د. خالد بن عثمان السبت', 'أثنى عليها الشيخ'),
 ('b12', 'mahdi', 'recommend', 190, None, 'عبد الرزاق المهدى'),
 ('b12', 'rayyan', 'recommend', 817, None, 'طبعة الريان'),
 ('b12', 'awlad-shaykh-new', 'recommend', 1326, None, 'هي طبعة جيدة وقيمة'),
 ('b12', 'awlad-shaykh-new', 'recommend', 1327, None, 'هى طبعه جيده'),
 ('b12', 'awlad-shaykh-new', 'criticize', 1336, None, 'كفى بهذه الطبعة إجحافا'),
 ('b12', 'awlad-shaykh-new', 'criticize', 1337, None, 'هذه الطبعة غير متقنة'),
 ('b15', 'faqi', 'recommend', 127, None, 'وأفضل الطبعات طبعة الفقي'),
 ('b15', 'faqi', 'recommend', 127, 'الشيخ عبد العزيز السعيد', 'فقال عيك بنسخة الفقي'),
 ('b15', 'faqi', 'recommend', 129, None, 'وأتقنها -حتى الآن- طبعة الفقي'),
 ('b15', 'faqi', 'recommend', 542, None, 'وهي جيدة في الاجمال'),
 ('b15', 'binbaz-imtiyaz', 'recommend', 129, None, 'ولعلها أصح الطبعات'),
 ('b15', 'zuhairi', 'recommend', 132, 'الشيخ عبدالكريم الخضير', 'طبعة الزهيري'),
 ('b15', 'zuhairi', 'recommend', 218, 'الشيخ سليمان العيسى', 'يثني كثيراً على نسخة الشيخ سمير الزهيري'),
 ('b15', 'zuhairi', 'recommend', 218, None, 'وهي جيدة في الحقيقة'),
 ('b15', 'zuhairi', 'recommend', 534, None, 'من أجود الطبعات'),
 ('b15', 'zuhairi', 'criticize', 221, None, 'فلي عليه ملاحظات'),
 ('b15', 'awadallah', 'recommend', 228, 'الشيخ عبدالكريم الخضير', 'طبعة الشيخ طارق عوض الله أو على سمير الزهيري'),
 ('b15', 'awadallah', 'recommend', 222, None, 'طبعة الشيخ الفاضل طارق عوض الله'),
 ('b15', 'awadallah', 'recommend', 535, None, 'طبعة طارق عوض الله'),
 ('b15', 'awadallah', 'recommend', 688, None, 'نسخة الشيخ طارق عوض الله أحسن'),
 ('b15', 'sababiti', 'recommend', 213, None, 'عصام الدين سيد السبابطي'),
 ('b15', 'sababiti', 'criticize', 214, None, 'أسوأ طبعة'),
 ('b15', 'kutbi', 'recommend', 133, None, 'محمد أمين الكتبي'),
 ('b15', 'radwan', 'recommend', 133, None, 'طبعة رضوان محمد رضوان'),
 ('b15', 'hizam', 'recommend', 225, None, 'وهي الأفضل من حيث التحقيق'),
 ('b15', 'halabi', 'recommend', 506, None, 'مصطفى البابي الحلبي'),
 ('b16', 'faryabi-tayba', 'recommend', 485, None, 'وقد تميزت هذه الطبعة'),
 ('b20', 'fawzan', 'recommend', 370, None, 'هي في الحقيقة جيدة'),
 ('b21', 'namla', 'recommend', 41, None, 'تحقيق الكدتور النتملة'),
 ('b21', 'namla', 'recommend', 925, None, 'طبعة الشيخ الدكتور عبد الكريم النملة'),
 ('b21', 'namla', 'recommend', 1283, None, 'ط النمة'),
 ('b21', 'shaaban', 'recommend', 925, None, 'طبعة الشيخ شعبان إسماعيل'),
 ('b22', 'habdan', 'recommend', 178, None, 'طبعة دار ابن خزيمة'),
 ('b22', 'habdan', 'recommend', 180, None, 'بتحقيق الشيخ محمد الهبدان'),
 ('b22', 'askar-watan', 'recommend', 714, None, 'طبعة العسكر الثانية'),
 ('b23', 'ajmi', 'recommend', 1323, None, 'محمد ناصر العجمي'),
 ('b23', 'ajmi', 'recommend', 1324, None, 'نعم صدقت'),
 ('b24', 'eid', 'recommend', 409, None, 'طبعة العيد أفضل'),
 ('b24', 'faryabi', 'recommend', 411, None, 'طبعة الشيخ نظر الفريابي أفضل'),
 ('b24', 'faryabi', 'recommend', 413, None, 'طبعة الفريابي أحسن'),
 ('b27', 'turki-helw', 'recommend', 146, None, 'أفضل طبعات المغني طبعة هجر'),
 ('b27', 'manar-fikr', 'recommend', 146, None, 'تليها طبعة دار الفكر الطبعة القديمة'),
 ('b27', 'turki-helw', 'recommend', 767, None, 'طبعة نفيسة متقنة'),
 ('b27', 'turki-helw', 'recommend', 1141, None, 'بتحقيق الشيخ التركي والشيخ الحلو'),
 ('b27', 'turki-helw', 'recommend', 1143, None, 'صدقت'),
 ('b27', 'turki-helw', 'recommend', 1144, None, 'طبعة دار عالم الكتب'),
 ('b27', 'turki-helw', 'recommend', 1391, None, 'تحقيق التركي والحلو'),
 ('b27', 'turki-helw', 'recommend', 1811, None, 'وهي من أفضل الطبعات'),
 ('b28', 'turki-hajr', 'recommend', 400, None, 'الصادرة عن دار هجر'),
 ('b28', 'turki-hajr', 'recommend', 405, None, 'من أفضل الطبعات'),
 ('b28', 'faqi', 'recommend', 400, None, 'يليها طبعة الفقي'),
 ('b32', 'old-egypt', 'recommend', 693, None, 'فعليك بهذه الطبعة'),
 ('b32', 'ilmiyya', 'criticize', 699, None, 'آلاف من الأخطاء'),
 ('b33', 'halabi', 'recommend', 1516, None, 'طبعة الحلبي افضل الطبعات'),
 ('b33', 'halabi', 'recommend', 1517, None, 'طبعة الحلبي جيدة'),
 ('b33', 'madar', 'recommend', 1517, None, 'وهي ممتازة'),
 ('b33', 'madar', 'criticize', 1520, None, 'احذر كذلك من طبعات دار المدار الإسلامي'),
 ('b33', 'hattab', 'recommend', 1082, None, 'حاشية الموَّاق'),
 ('b36', 'faruq', 'recommend', 726, None, 'أفضل طبعات التمهيد هى طبعة الفاروق'),
 ('b36', 'faruq', 'recommend', 801, None, 'طبعة الفاروق احسن طبعات الكتاب'),
 ('b36', 'faruq', 'criticize', 728, None, 'وكان بها تصحيفات'),
 ('b36', 'turki-hajr', 'recommend', 728, None, 'موسوعة شروح الموطأ طبعة هجر'),
 ('b36', 'turki-hajr', 'recommend', 732, None, 'وعليك بها'),
 ('b36', 'turki-hajr', 'recommend', 798, None, 'اشتريت طبعة التركي وهي جيدة'),
 ('b36', 'turki-hajr', 'criticize', 736, None, 'طبعة التركى قد تصرف فيها محققوها'),
 ('b36', 'morocco', 'recommend', 800, None, 'طبعة وزارة الأوقاف المغربية'),
 ('b36', 'morocco', 'criticize', 801, None, 'الطبعة المغربية بها سقط'),
 ('b40', 'irshad', 'recommend', 981, None, 'مكتبة الإرشاد بجدة'),
 ('b40', 'irshad', 'recommend', 1862, None, 'طبعة مكتبة الارشاد في جدة'),
 ('b40', 'irshad', 'recommend', 1865, None, 'فأحسن طبعة له هي طبعة التي بتحقيق وإكمال محمد نجيب المطيعي'),
 ('b40', 'alam-kutub', 'recommend', 1887, None, 'هي أجود الطبعات'),
 ('b40', 'ilmiyya', 'recommend', 991, None, 'مثل المجموع للنووي'),
 ('b43', 'nabhan', 'recommend', 109, None, 'حايف النبهان'),
 ('b44', 'asriyya', 'recommend', 858, None, 'جيدة نوعاً ما'),
 ('b44', 'fadila', 'recommend', 859, None, 'طبعة دار الفضيلة من أفضل الطبعات'),
 ('b44', 'khatib-uruba', 'recommend', 861, None, 'وهي ممتازة'),
 ('b44', 'mustaqbal', 'criticize', 620, None, 'وفي أول أبياتها أخطاء'),
 ('b46', 'muhyiddin', 'recommend', 836, None, 'محمد محيي الدين عبدالحميد'),
 ('b47', 'muhyiddin', 'recommend', 45, None, 'شرح ابن عقيل تحقيق محمد محي الدين'),
 ('b47', 'muhyiddin-saada', 'recommend', 595, None, 'فقد فزت'),
 ('b47', 'muhyiddin-asriyya', 'criticize', 595, None, 'فر من طبعات العصرية'),
 ('b47', 'muhyiddin-asriyya', 'criticize', 591, None, 'ولكنه طبعة سيئة'),
 ('b47', 'maahid', 'recommend', 54, None, 'من أفضل الطبعات'),
 ('b51', 'bajis-arnaut', 'recommend', 161, None, 'بتحقيق الأرنؤوط و باجس جيدة'),
 ('b51', 'awadallah-jawzi', 'recommend', 161, None, 'وكذلك طارق عوض الله'),
 ('b51', 'hilali-jawzi', 'recommend', 165, None, 'سليم الهلالي'),
 ('b51', 'bajis-arnaut', 'recommend', 300, None, 'بتحقيق شعيب الأرناؤوط جيدة'),
 ('b51', 'abunur', 'recommend', 300, None, 'لاباس بها'),
 ('b51', 'awadallah-jawzi', 'recommend', 300, None, 'بتحقيق شيخنا طارق بن عوض الله'),
 ('b51', 'abunur', 'recommend', 302, None, 'أحسن هذه الطبعات'),
 ('b51', 'awadallah-jawzi', 'recommend', 310, None, 'أفضل الطبعات طبعتي طارق عوض الله و الرسالة'),
 ('b51', 'bajis-arnaut', 'recommend', 310, None, 'أفضل الطبعات طبعتي طارق عوض الله و الرسالة'),
 ('b51', 'bajis-arnaut', 'recommend', 1065, None, 'تحقيق الشيخ شعيب الأرناؤوط وإبراهيم'),
 ('b51', 'safa', 'criticize', 299, None, 'كثيرة الأخطاء'),
 ('b51', 'safa', 'criticize', 301, None, 'دار الصفا هذه عليهم من الله ما يستحقون'),
 ('b52', 'risala', 'recommend', 286, None, 'عليك يا أخي بطبعة الرسالة'),
 ('b52', 'ilmiyya', 'criticize', 286, None, 'أعني دار الكتب العلمية'),
 ('b52', 'risala', 'recommend', 477, None, 'السير الرسالة أفضلها'),
 ('b52', 'risala', 'recommend', 478, None, 'طبعة الرسالة أجود الطبعات'),
 ('b52', 'risala', 'recommend', 1160, None, 'بلا منازع الرسالة'),
 ('b52', 'risala', 'recommend', 1297, None, 'افضل الطبعات هي طبعة دار الرسالة'),
 ('b52', 'risala', 'recommend', 1298, None, 'فهى ارقى الطبعات'),
 ('b52', 'risala', 'recommend', 1381, None, 'وهى عند مؤسسة الرسالة'),
 ('b52', 'risala', 'recommend', 1683, None, 'طبعة الرسالة أقوى الطبعات بلا منافس'),
 ('b52', 'fikr', 'recommend', 1292, None, 'افضل طبعات السير هى طبعه دار الفكر بيروت'),
 ('b52', 'tawfiqiyya', 'criticize', 1381, None, 'لا تشترهما'),
 ('b52', 'hadith', 'criticize', 1307, None, 'لا تستحق حتى التعل'),
 ('b53', 'muniriyya', 'recommend', 722, None, 'أراها جيدة'),
 ('b53', 'muniriyya', 'recommend', 1103, 'الشيخ عبدالكريم الخضير', 'الطبعة المنيرية أنها فاخرة'),
 ('b53', 'salafiyya', 'recommend', 1103, 'الشيخ عبدالكريم الخضير', 'المكتبة السلفية أنها جيدة'),
 ('b54', 'ali-hasan', 'recommend', 458, None, 'وهي جيدة'),
 ('b54', 'alam-fawaid', 'recommend', 1128, None, 'وجدتها جيدة جدا'),
 ('b54', 'alam-fawaid', 'recommend', 1130, None, 'مع تفضيلي لطبعات دار عالم الفوائد'),
 ('b54', 'alam-fawaid', 'recommend', 1219, None, 'فأقوم طبعاته ما صدرت عن دار عالم الفوائد'),
 ('b54', 'alam-fawaid', 'recommend', 1503, None, 'بل طبعة دار عالم الفوائد'),
 ('b54', 'alam-fawaid', 'recommend', 1254, None, 'المتميِّزة'),
 ('b56', 'wafa', 'recommend', 350, None, 'طبعة دار الوفاء'),
 ('b56', 'qasim', 'recommend', 353, None, 'ولا أقدم على ابن قاسم أي طبعة'),
 ('b56', 'wafa', 'recommend', 622, None, 'طبعة الوفاء أفضل من القديمة'),
 ('b56', 'wafa', 'recommend', 625, None, 'بالفعل طبعة الوفاء أفضل'),
 ('b56', 'wafa', 'recommend', 627, None, 'أنا أفضل طبعة الوفاء'),
 ('b56', 'wafa', 'recommend', 1073, None, 'أحسن وأجود طبعة موجودة'),
]

def main():
    import re
    for b, e, st, i, who, phrase in OPS:
        p = POSTS[i]
        strip = lambda x: re.sub('[\u064B-\u0652\u0670\u0640]', '', x)
        assert strip(phrase) in strip(p['text']), (i, phrase)
    data = json.load(open(OUT))
    data['recSources'] = [s for s in data.get('recSources', []) if s['id'] != SRC['id']] + [SRC]
    books = {b['id']: b for b in data['books']}
    for b in books.values():
        b['opinions'] = [o for o in b['opinions'] if o.get('source') != SRC['id']]
    for (b, e), (label, ed, pub) in NEW.items():
        if e not in {x['id'] for x in books[b]['editions']}:
            x = {'id': e, 'label': label}
            if ed: x['editors'] = ed
            if pub: x['publisher'] = pub
            books[b]['editions'].append(x)
    n = 0
    for b, e, st, i, who, phrase in OPS:
        p = POSTS[i]
        who = who or p['who']
        bk = books[b]
        assert e in {x['id'] for x in bk['editions']}, (b, e)
        # لا يُحسب الشخص مرتين للطبعة نفسها، ولو جاء من مصدرين
        if any(o['edition'] == e and o['who'] == who and o['stance'] == st for o in bk['opinions']):
            continue
        bk['opinions'].append({'edition': e, 'stance': st, 'who': who, 'source': SRC['id'], 'post': i,
                               'thread': p['thread'], 'date': p['date'], 'line': phrase,
                               'url': 'https://al-maktaba.org/book/' + p['thread']})
        bk['researched'] = SRC['archived']; n += 1
    json.dump(data, open(OUT, 'w'), ensure_ascii=False, indent=2)
    print('أُضيف', n, 'ترشيحًا من', SRC['site'])

if __name__ == '__main__':
    main()
