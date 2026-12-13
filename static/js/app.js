const SHOW_DOCS = false; // true = show the ERD & data dictionary page in the sidebar and search (the #/docs page itself is kept)
/* NileKitchen Supply – front end. Talks to the Flask API (/api/...) which stores everything in SQL Server. */
// Field spec: type[:arg][flags]  types t n d dt b e fk:Table en:A|B  flags * required ! unique ~ read-only/derived
const S = {
  Restaurants: {
    g: 'Customers & catalog',
    id: 'restaurant_id',
    lab: 'restaurant_name',
    f: { restaurant_name: 't*', commercial_reg_no: 't!', contact_email: 'e', created_at: 'dt' },
  },
  Branches: {
    id: 'branch_id',
    lab: 'branch_name',
    f: {
      restaurant_id: 'fk:Restaurants*',
      branch_name: 't*',
      city: 't',
      address: 't',
      manager_name: 't',
      phone: 't',
    },
  },
  Category: {
    id: 'category_id',
    lab: 'category_name',
    f: { category_name: 't*', storage_type: 'en:Dry|Chilled|Frozen*' },
  },
  Item: {
    id: 'item_id',
    lab: 'item_name',
    f: {
      category_id: 'fk:Category*',
      sku_code: 't*!',
      item_name: 't*',
      unit_of_measure: 't',
      reorder_level: 'n',
      is_perishable: 'b',
    },
  },
  Supplier: {
    g: 'Sourcing & inventory',
    id: 'supplier_id',
    lab: 'supplier_name',
    f: { supplier_name: 't*', contact_phone: 't', city: 't', rating: 'n' },
  },
  Warehouse: {
    id: 'warehouse_id',
    lab: 'warehouse_name',
    f: { warehouse_name: 't*', city: 't', capacity_pallets: 'n', has_cold_storage: 'b' },
  },
  Inventory_Batch: {
    id: 'batch_id',
    lab: 'batch_number',
    f: {
      item_id: 'fk:Item*',
      warehouse_id: 'fk:Warehouse*',
      supplier_id: 'fk:Supplier*',
      batch_number: 't*',
      quantity_available: 'n*',
      expiry_date: 'd',
      received_at: 'dt',
    },
  },
  SupplierItems: {
    pk: ['supplier_id', 'item_id'],
    f: {
      supplier_id: 'fk:Supplier*',
      item_id: 'fk:Item*',
      unit_cost: 'n*',
      lead_time_days: 'n',
      is_preferred: 'b',
    },
  },
  Purchase_Order: {
    g: 'Ordering & billing',
    id: 'po_id',
    f: {
      branch_id: 'fk:Branches*',
      warehouse_id: 'fk:Warehouse*',
      order_status: 'en:Pending|Confirmed|Dispatched|Delivered|Cancelled*',
      order_date: 'dt*',
      requested_delivery_date: 'd',
      total_amount: 'n~',
    },
  },
  PurchaseOrderItems: {
    pk: ['po_id', 'item_id'],
    f: { po_id: 'fk:Purchase_Order*', item_id: 'fk:Item*', quantity_ordered: 'n*', unit_price: 'n*' },
  },
  Invoice: {
    id: 'invoice_id',
    f: {
      po_id: 'fk:Purchase_Order*!',
      supplier_id: 'fk:Supplier*',
      issue_date: 'd*',
      due_date: 'd',
      net_amount: 'n*',
      payment_status: 'en:Unpaid|Partial|Paid*',
    },
  },
  Driver: {
    g: 'Fulfilment',
    id: 'driver_id',
    lab: 'full_name',
    f: { full_name: 't*', phone: 't', license_number: 't!', status: 'en:Available|On trip|Off duty' },
  },
  Delivery_Vehicle: {
    id: 'vehicle_id',
    lab: 'plate_number',
    f: { plate_number: 't*!', vehicle_type: 't', max_load_kg: 'n', has_refrigeration: 'b' },
  },
  Delivery: {
    id: 'delivery_id',
    f: {
      po_id: 'fk:Purchase_Order*!',
      driver_id: 'fk:Driver*',
      vehicle_id: 'fk:Delivery_Vehicle*',
      delivery_status: 'en:Scheduled|In transit|Delivered|Failed',
      dispatched_at: 'dt',
      delivered_at: 'dt',
      temp_check_ok: 'b',
    },
  },
  Return: {
    g: 'Returns',
    id: 'return_id',
    f: {
      po_id: 'fk:Purchase_Order*',
      batch_id: 'fk:Inventory_Batch*',
      item_id: 'fk:Item~',
      quantity_returned: 'n*',
      return_reason: 't',
      return_action: 'en:Refund|Replace|Credit note',
      refund_amount: 'n',
      return_status: 'en:Pending|Approved|Rejected|Completed',
      created_at: 'dt',
    },
  },
};
const $ = (s, e = document) => e.querySelector(s),
  esc = s =>
    String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let G;
for (const t in S) {
  const e = S[t];
  G = e.g || G;
  e.g0 = G;
  const en = t.replace(/_/g, ' ');
  Object.defineProperty(e, 'g', { get: () => L(e.g0), configurable: true });
  Object.defineProperty(e, 'name', { get: () => (LANG == 'ar' ? TN[t] || en : en), configurable: true });
  e.pk = e.pk || [e.id];
  e.auto = !!e.id;
  e.cols = {};
  for (const f in e.f) {
    const m = e.f[f].match(/^([a-z]+)(?::([^*!~]+))?([*!~]*)$/);
    e.cols[f] = {
      type: m[1],
      arg: m[2],
      req: m[3].includes('*'),
      uniq: m[3].includes('!'),
      ro: m[3].includes('~'),
    };
  }
  e.ks = e.auto ? [e.id, ...Object.keys(e.f)] : Object.keys(e.f);
}
/* ---- i18n: English / Arabic (UI text is translated in the DOM; data values stay as stored) ---- */
let LANG = 'en';
try {
  LANG = localStorage.getItem('nk-lang') == 'ar' ? 'ar' : 'en';
} catch (e) {}
const TN = {
  Restaurants: 'المطاعم',
  Branches: 'الفروع',
  Category: 'الفئات',
  Item: 'الأصناف',
  Supplier: 'الموردون',
  Warehouse: 'المخازن',
  Inventory_Batch: 'دفعات المخزون',
  SupplierItems: 'أسعار الموردين',
  Purchase_Order: 'طلبات التوريد',
  PurchaseOrderItems: 'بنود طلبات التوريد',
  Invoice: 'الفواتير',
  Driver: 'السائقون',
  Delivery_Vehicle: 'مركبات التوصيل',
  Delivery: 'رحلات التوصيل',
  Return: 'المرتجعات',
};
const SINGT = {
  Restaurants: 'مطعم',
  Branches: 'فرع',
  Category: 'فئة',
  Item: 'صنف',
  Supplier: 'مورد',
  Warehouse: 'مخزن',
  Inventory_Batch: 'دفعة',
  SupplierItems: 'سعر مورد',
  Purchase_Order: 'طلب',
  PurchaseOrderItems: 'بند',
  Invoice: 'فاتورة',
  Driver: 'سائق',
  Delivery_Vehicle: 'مركبة',
  Delivery: 'رحلة',
  Return: 'مرتجع',
};
const SING = {};
for (const t in TN) SING[TN[t]] = SINGT[t];
const DICT = Object.fromEntries(
  `dashboard|لوحة المؤشرات
main navigation|التنقل الرئيسي
skip to content|تخطي إلى المحتوى
open menu|فتح القائمة
hide menu|إخفاء القائمة
show menu|إظهار القائمة
breadcrumb|مسار التنقل
fresh supply, zero kitchen downtime|توريد طازج.. ومطبخ بلا توقف
customers & catalog|العملاء والكتالوج
sourcing & inventory|التوريد والمخزون
ordering & billing|الطلبات والفواتير
fulfilment|التجهيز والتوصيل
returns|المرتجعات
project|المشروع
data|البيانات
erd & data dictionary|مخطط العلاقات وقاموس البيانات
export as sql|تصدير كملف SQL
dark mode|الوضع الداكن
light mode|الوضع الفاتح
search|بحث
search (ctrl+k)|بحث (Ctrl+K)
print / save as pdf|طباعة / حفظ كـ PDF
orders, stock and payments at a glance|الطلبات والمخزون والمدفوعات في لمحة
how the database is designed|كيف صُممت قاعدة البيانات
not found|غير موجود
page not found.|الصفحة غير موجودة.
can’t load the data|تعذّر تحميل البيانات
make sure the flask server is running (python app.py) and sql server is reachable, then reload this page.|تأكد من تشغيل خادم Flask (python app.py) ومن إمكانية الوصول إلى SQL Server، ثم أعد تحميل الصفحة.
close|إغلاق
cancel|إلغاء
confirm|تأكيد
please confirm|يرجى التأكيد
edit|تعديل
delete|حذف
view details|عرض التفاصيل
select…|اختر…
required|مطلوب
add record|إضافة سجل
save changes|حفظ التغييرات
save|حفظ
add the first one|أضف أول سجل
no records match.|لا توجد سجلات مطابقة.
sort by…|ترتيب حسب…
record added|تمت إضافة السجل
changes saved|تم حفظ التغييرات
record deleted|تم حذف السجل
sql file downloaded|تم تنزيل ملف SQL
this combination already exists.|هذه التركيبة موجودة بالفعل.
expiry date cannot be before the received date.|لا يمكن أن يسبق تاريخ الصلاحية تاريخ الاستلام.
delete record?|حذف السجل؟
delete record|حذف السجل
no refrigeration|لا يوجد تبريد
this order has perishable items but the vehicle has no refrigeration. save anyway?|يحتوي هذا الطلب على أصناف قابلة للتلف لكن المركبة غير مجهزة بالتبريد. هل تريد الحفظ على أي حال؟
save anyway|احفظ على أي حال
order progress|تقدم الطلب
ordered|تاريخ الطلب
total (egp)|الإجمالي (ج.م)
items|الأصناف
qty|الكمية
line total|إجمالي البند
no items yet.|لا توجد أصناف بعد.
temperature check|فحص درجة الحرارة
not dispatched yet.|لم يتم الشحن بعد.
due|الاستحقاق
payment|الدفع
not invoiced yet.|لم تصدر فاتورة بعد.
reason|السبب
no returns.|لا توجد مرتجعات.
invoice|الفاتورة
delivery|التوصيل
no data yet.|لا توجد بيانات بعد.
dry|جاف
chilled|مبرد
frozen|مجمد
pending|قيد الانتظار
confirmed|مؤكد
dispatched|تم الشحن
delivered|تم التسليم
cancelled|ملغي
unpaid|غير مدفوع
partial|مدفوع جزئياً
paid|مدفوع
available|متاح
on trip|في رحلة
off duty|خارج الخدمة
scheduled|مجدول
in transit|في الطريق
failed|فشل
refund|استرداد
replace|استبدال
credit note|إشعار دائن
approved|تمت الموافقة
rejected|مرفوض
completed|مكتمل
passed|مطابق
not passed|غير مطابق
not recorded|غير مسجل
restaurant name|اسم المطعم
commercial reg no|رقم السجل التجاري
contact email|البريد الإلكتروني
created at|تاريخ الإنشاء
restaurant|المطعم
branch name|اسم الفرع
city|المدينة
address|العنوان
manager name|اسم المدير
phone|الهاتف
category name|اسم الفئة
storage type|نوع التخزين
category|الفئة
sku code|كود الصنف (SKU)
item name|اسم الصنف
unit of measure|وحدة القياس
reorder level|حد إعادة الطلب
is perishable|قابل للتلف
supplier name|اسم المورد
contact phone|هاتف التواصل
rating|التقييم
warehouse name|اسم المخزن
capacity pallets|السعة (طبليات)
has cold storage|به تخزين مبرد
item|الصنف
warehouse|المخزن
supplier|المورد
batch number|رقم الدفعة
quantity available|الكمية المتاحة
expiry date|تاريخ الصلاحية
received at|تاريخ الاستلام
unit cost|تكلفة الوحدة
lead time days|مدة التوريد (أيام)
is preferred|مفضّل
branch|الفرع
order status|حالة الطلب
order date|تاريخ الطلب
requested delivery date|تاريخ التسليم المطلوب
total amount|المبلغ الإجمالي
po|طلب التوريد
quantity ordered|الكمية المطلوبة
unit price|سعر الوحدة
issue date|تاريخ الإصدار
due date|تاريخ الاستحقاق
net amount|صافي المبلغ
payment status|حالة الدفع
full name|الاسم الكامل
license number|رقم الرخصة
status|الحالة
plate number|رقم اللوحة
vehicle type|نوع المركبة
max load kg|الحمولة القصوى (كجم)
has refrigeration|مجهزة بالتبريد
delivery status|حالة التوصيل
dispatched at|وقت الإرسال
delivered at|وقت التسليم
temp check ok|فحص الحرارة سليم
driver|السائق
vehicle|المركبة
batch|الدفعة
quantity returned|الكمية المرتجعة
return reason|سبب الإرجاع
return action|إجراء الإرجاع
refund amount|مبلغ الاسترداد
return status|حالة المرتجع
restaurant id|رقم المطعم
branch id|رقم الفرع
category id|رقم الفئة
item id|رقم الصنف
supplier id|رقم المورد
warehouse id|رقم المخزن
batch id|رقم الدفعة
po id|رقم الطلب
invoice id|رقم الفاتورة
driver id|رقم السائق
vehicle id|رقم المركبة
delivery id|رقم الرحلة
return id|رقم المرتجع
customize|تخصيص
done|تم
reset|إعادة ضبط
add widget|إضافة عنصر
edit widget|تعديل العنصر
duplicate|تكرار
remove|إزالة
move earlier|نقل للأمام
move later|نقل للخلف
drag cards or use the arrows to reorder.|اسحب البطاقات أو استخدم الأسهم لإعادة الترتيب.
widget added|تمت إضافة العنصر
widget saved|تم حفظ العنصر
dashboard reset|تمت إعادة ضبط اللوحة
reset dashboard?|إعادة ضبط اللوحة؟
restore the default dashboard? your custom widgets will be removed.|استعادة اللوحة الافتراضية؟ ستتم إزالة العناصر المخصصة.
remove widget?|إزالة العنصر؟
no data for these filters.|لا توجد بيانات لهذه التصفية.
no batches recorded yet.|لا توجد دفعات مسجلة بعد.
your dashboard is empty.|لوحتك فارغة.
expires|تنتهي في
expired|منتهية الصلاحية
total|الإجمالي
by|حسب
and|و
only|فقط
excluding|باستثناء
period|الفترة
all time|كل الفترات
last 30 days|آخر 30 يوماً
last 90 days|آخر 90 يوماً
last 6 months|آخر 6 أشهر
last 12 months|آخر 12 شهراً
custom range…|نطاق مخصص…
from|من
to|إلى
from date|من تاريخ
to date|إلى تاريخ
all restaurants|كل المطاعم
printed|تاريخ الطباعة
earliest expiry first (fefo), so the oldest stock leaves before it spoils.|الأقرب انتهاءً أولاً (FEFO) ليخرج الأقدم قبل أن يفسد.
title|العنوان
leave blank to name it automatically|اتركه فارغاً للتسمية تلقائياً
display as|العرض كـ
width|العرض
measure|المقياس
group by|التجميع حسب
break down by (optional)|التقسيم حسب (اختياري)
show top|عرض الأعلى
order|الترتيب
only where|فقط حيث
…is one of|…هو أحد
exclude those values instead|استبعاد هذه القيم بدلاً من ذلك
accent colour|لون التمييز
single number (kpi)|رقم مفرد (مؤشر)
column chart|مخطط أعمدة
ranked bars|أشرطة مرتبة
line chart|مخطط خطي
area chart|مخطط مساحي
donut chart|مخطط دائري
fefo expiry table|جدول الصلاحية (FEFO)
¼ (small)|¼ (صغير)
full width|عرض كامل
highest first|الأعلى أولاً
a → z|أ ← ي
teal|أخضر مزرق
blue|أزرق
amber|كهرماني
red|أحمر
none|بدون
purchase orders|طلبات التوريد
order lines (items sold)|بنود الطلبات (الأصناف المباعة)
invoices|الفواتير
inventory batches|دفعات المخزون
deliveries|رحلات التوصيل
orders|الطلبات
lines|البنود
batches|الدفعات
order value|قيمة الطلبات
line value|قيمة البنود
quantity|الكمية
units in stock|الوحدات في المخزون
stock value (at supplier cost)|قيمة المخزون (بسعر المورد)
transit hours|ساعات التوصيل
month|الشهر
storage|التخزين
expiry|الصلاحية
cold chain|سلسلة التبريد
action|الإجراء
within 30 days|خلال 30 يوماً
31–90 days|31–90 يوماً
over 90 days|أكثر من 90 يوماً
no expiry|بدون صلاحية
open orders|الطلبات المفتوحة
unpaid invoices|الفواتير غير المدفوعة
batches expiring within 30 days|دفعات تنتهي خلال 30 يوماً
order value by month|قيمة الطلبات حسب الشهر
invoices by payment status|الفواتير حسب حالة الدفع
orders by status|الطلبات حسب الحالة
units in stock by warehouse|الوحدات في المخزون حسب المخزن
top items by sales value|أعلى الأصناف من حيث قيمة المبيعات
returns by reason|المرتجعات حسب السبب
stock to ship first|المخزون الذي يُشحن أولاً
order summary|ملخص الطلب
details|التفاصيل
record|السجل
items supplied|الأصناف الموردة
invoiced (egp)|قيمة الفواتير (ج.م)
unpaid (egp)|غير المدفوع (ج.م)
order value (egp)|قيمة الطلبات (ج.م)
orders served|الطلبات المخدومة
branches|الفروع
about the project|عن المشروع
nilekitchen supply coordinates ingredient procurement, cold-chain warehouse storage, branch ordering, fleet dispatch, invoicing and returns for partner restaurants. stock is issued first-expired-first-out (fefo) using each batch’s expiry date.|تنسّق نايل كيتشن سابلاي توريد المكوّنات والتخزين المبرّد في المخازن وطلبات الفروع وتشغيل أسطول التوصيل والفوترة والمرتجعات للمطاعم الشريكة. يُصرف المخزون وفق مبدأ الأقرب انتهاءً للصلاحية أولاً (FEFO) اعتماداً على تاريخ صلاحية كل دفعة.
entities|الكيانات
tables (3nf)|الجداول (3NF)
foreign keys|المفاتيح الأجنبية
junction tables|جداول الربط
database|قاعدة البيانات
conceptual erd|مخطط الكيانات والعلاقات (ERD)
select the diagram to open it full size.|اضغط على المخطط لفتحه بالحجم الكامل.
data dictionary|قاموس البيانات
junction table|جدول ربط
text|نص
number|رقم
date|تاريخ
date & time|تاريخ ووقت
yes / no|نعم / لا
email|بريد إلكتروني
list|قائمة
global search|بحث شامل
search restaurants, orders, items, suppliers…|ابحث في المطاعم والطلبات والأصناف والموردين…
results|النتائج
no results found.|لا توجد نتائج.
type to search restaurants, orders, items and suppliers.|اكتب للبحث في المطاعم والطلبات والأصناف والموردين.
↑↓ navigate · enter open · esc close|↑↓ تنقل · Enter فتح · Esc إغلاق
pages|الصفحات
restaurants|المطاعم
suppliers|الموردون
cairo|القاهرة
giza|الجيزة
alexandria|الإسكندرية
mansoura|المنصورة
tanta|طنطا
port said|بورسعيد
suez|السويس
ismailia|الإسماعيلية
damietta|دمياط
zagazig|الزقازيق
nasr city|مدينة نصر
new cairo|القاهرة الجديدة
maadi|المعادي
sheikh zayed|الشيخ زايد
6th of october|6 أكتوبر
columns|الأعمدة
show columns|إظهار الأعمدة
show all columns|إظهار كل الأعمدة
row density|كثافة الصفوف
comfortable rows|صفوف مريحة
compact rows|صفوف مضغوطة
needs attention|يحتاج إلى اهتمام
trends & breakdowns|الاتجاهات والتفاصيل
egp|ج.م
live status · not affected by the period filter|الحالة الحالية · لا تتأثر بفلتر الفترة
nothing needs attention right now.|لا شيء يحتاج إلى اهتمام الآن.
expired batches with stock|دفعات منتهية الصلاحية وما زال بها مخزون
expiring within 7 days|تنتهي صلاحيتها خلال 7 أيام
overdue invoices|فواتير متأخرة السداد
failed temperature checks|فحوصات حرارة غير ناجحة
late orders|طلبات متأخرة
items below reorder level|أصناف أقل من حد إعادة الطلب
restock soon|يلزم إعادة التخزين قريباً
delivered without a passed check|سُلّمت دون فحص ناجح
click to view records|اضغط لعرض السجلات
last 30 days vs previous 30|آخر 30 يوماً مقابل 30 يوماً السابقة
last 30 days|آخر 30 يوماً
previous 30 days|الـ 30 يوماً السابقة
selected period|الفترة المحددة
previous period|الفترة السابقة
new|جديد
up|ارتفاع
down|انخفاض
no change|دون تغيير
trend over time|الاتجاه عبر الزمن`
    .split('\n')
    .map(l => {
      const i = l.indexOf('|');
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);
const PAT = [
  [/^vs previous (\d+) days$/, m => 'مقارنة بالـ ' + m[1] + ' يوماً السابقة'],
  [/^([\d.,]+) units$/, m => m[1] + ' وحدة'],
  [/^(\d+) out of stock$/, m => m[1] + ' نفد من المخزون'],
  [/^oldest due (.+)$/, m => 'الأقدم موعده ' + m[1]],
  [/^alert: (.+)$/i, m => 'تنبيه: ' + L(m[1])],
  [/^search (.+)…$/i, m => 'ابحث في ' + L(m[1]) + '…'],
  [/^add (.+)$/i, m => 'إضافة ' + (SING[m[1]] || L(m[1]))],
  [/^edit (.+)$/i, m => 'تعديل ' + (SING[m[1]] || L(m[1]))],
  [/^no (.+) yet\.$/i, m => 'لا توجد ' + L(m[1]) + ' بعد.'],
  [/^(\d+) records?$/, m => m[1] + ' سجل'],
  [/^(\d+) of (\d+)$/, m => m[1] + ' من ' + m[2]],
  [/^(\d+) days left$/, m => 'متبقي ' + m[1] + ' يوم'],
  [/^purchase order #(\d+)$/i, m => 'طلب توريد رقم ' + m[1]],
  [/^([\d.,]+) EGP$/, m => m[1] + ' ج.م'],
  [/^from dashboard: (.+)$/i, m => 'من لوحة المؤشرات: ' + L(m[1])],
  [/^please fill in “(.+)”\.$/, m => 'يرجى تعبئة حقل “' + L(m[1]) + '”.'],
  [
    /^“(.+)” must be unique — (.+) already exists\.$/,
    m => '“' + L(m[1]) + '” يجب أن يكون فريداً — ' + m[2] + ' موجود بالفعل.',
  ],
  [
    /^can’t delete: still used by (.+)\.$/,
    m =>
      'لا يمكن الحذف: مستخدم في ' +
      m[1]
        .split(', ')
        .map(x => {
          const q = x.match(/^(\d+) in (.+)$/);
          return q ? q[1] + ' في ' + L(q[2]) : x;
        })
        .join('، ') +
      '.',
  ],
  [/^delete “(.+)”\? this can’t be undone\.$/i, m => 'هل تريد حذف “' + m[1] + '”؟ لا يمكن التراجع عن ذلك.'],
  [/^remove “(.+)” from the dashboard\?$/, m => 'إزالة “' + m[1] + '” من اللوحة؟'],
  [/^(\d+) records? · via (.+)$/, m => m[1] + ' سجل · عبر ' + L(m[2])],
  [/^view all (\d+) →$/, m => 'عرض الكل (' + m[1] + ') ←'],
  [/^back to (.+)$/i, m => 'العودة إلى ' + L(m[1])],
  [/^fk → (.+)$/i, m => 'FK ← ' + m[1]],
  [/^count of (.+)$/, m => 'عدد ' + L(m[1])],
  [/^total (.+)$/, m => 'إجمالي ' + L(m[1])],
  [/^average (.+)$/, m => 'متوسط ' + L(m[1])],
  [/^(\d+) results?$/, m => m[1] + ' نتيجة'],
  [/^(.+) ([↑↓])$/, m => L(m[1]) + ' ' + m[2]],
  [/^(.+) · (.+)$/, m => L(m[1]) + ' · ' + L(m[2])],
  [/^([^:]{1,40}): (.+)$/, m => L(m[1]) + ': ' + L(m[2])],
];
const PATI = PAT.map(([r, f]) => [new RegExp(r.source, 'i'), f]);
function L(s) {
  if (LANG != 'ar' || typeof s != 'string') return s;
  const k = s.toLowerCase().trim();
  if (Object.hasOwn(DICT, k)) return DICT[k];
  for (const [r, f] of PATI) {
    const m = s.trim().match(r);
    if (m) return f(m);
  }
  return s;
}
const trN = n => {
  if (n.nodeType == 3) {
    const m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (m[2]) {
      const r = L(m[2]);
      if (r !== m[2]) n.nodeValue = m[1] + r + m[3];
    }
  } else if (n.nodeType == 1 && !/^(SCRIPT|STYLE)$/.test(n.tagName)) {
    for (const a of ['placeholder', 'aria-label', 'title']) {
      const v = n.getAttribute(a);
      if (v) {
        const r = L(v);
        if (r !== v) n.setAttribute(a, r);
      }
    }
    n.childNodes.forEach(trN);
  }
};

/* ---- icons (inline SVG, no dependencies) ---- */
const P = {
  columns: 'M4 4h16v16H4zM9.5 4v16M14.5 4v16',
  comfy: 'M4 6h16M4 12h16M4 18h16',
  compact: 'M4 4.5h16M4 8.5h16M4 12.5h16M4 16.5h16M4 20.5h16',
  chev: 'M6 9l6 6 6-6',
  dashboard: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
  store:
    'M3 9l1.5-5h15L21 9M4 9v11h16V9M9 20v-6h6v6M3 9c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3c0 1.7 1.3 3 3 3s3-1.3 3-3',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0116 0zM12 7a3 3 0 100 6 3 3 0 000-6z',
  tag: 'M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01',
  box: 'M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8',
  users:
    'M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
  warehouse: 'M3 21V9l9-6 9 6v12M7 21v-6h10v6M7 11h10',
  layers: 'M12 2l9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5',
  link: 'M10 13a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 11a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1',
  clipboard: 'M9 2h6v4H9zM15 4h3a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h3M9 12h6M9 16h4',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  receipt: 'M4 2v20l3-2 3 2 3-2 3 2 3-2V2l-3 2-3-2-3 2-3-2zM8 8h8M8 12h8M8 16h5',
  user: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
  truck:
    'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM18.5 21a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  nav: 'M3 11l19-9-9 19-2-8z',
  undo: 'M3 7v6h6M21 17a9 9 0 00-15-6.7L3 13',
  book: 'M4 19.5A2.5 2.5 0 016.5 17H20V2H6.5A2.5 2.5 0 004 4.5zM4 19.5V22h16',
  download: 'M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6',
  eye: 'M2 12s4-8 10-8 10 8 10 8-4 8-10 8S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6L6 18M6 6l12 12',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.3-4.3',
  clock: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2',
  wallet: 'M20 12V8H6a2 2 0 010-4h12v4M4 6v12a2 2 0 002 2h14v-4M18 12a2 2 0 000 4h4v-4z',
  inbox:
    'M22 12h-6l-2 3h-4l-2-3H2M5.5 5.1L2 12v6a2 2 0 002 2h16a2 2 0 002-2v-6l-3.5-6.9A2 2 0 0016.8 4H7.2a2 2 0 00-1.7 1.1z',
  check: 'M20 6L9 17l-5-5',
  alert: 'M12 22a10 10 0 100-20 10 10 0 000 20zM12 8v4M12 16h.01',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  wave: 'M2 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0M2 15c2-3 4-3 6 0s4 3 6 0 4-3 6 0',
};
const ic = (n, s = 18) =>
  `<svg class="ic" data-i="${n}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const IC = {
  Restaurants: 'store',
  Branches: 'pin',
  Category: 'tag',
  Item: 'box',
  Supplier: 'users',
  Warehouse: 'warehouse',
  Inventory_Batch: 'layers',
  SupplierItems: 'link',
  Purchase_Order: 'clipboard',
  PurchaseOrderItems: 'list',
  Invoice: 'receipt',
  Driver: 'user',
  Delivery_Vehicle: 'truck',
  Delivery: 'nav',
  Return: 'undo',
};

/* ---- data layer (swap for Flask later) ---- */
let db = {};
const FIX = new Map(); /* find() indexes */
async function call(method, url, body) {
  const r = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed (' + r.status + ')');
  return j;
}
const loadAll = async () => {
  db = await call('GET', '/api/all');
  IDX = null;
};
const rows = t => db[t],
  key = (t, r) => S[t].pk.map(k => r[k]).join('-'),
  find = (t, id) => {
    /* indexed lookup: built once per table, rebuilt when the data is reloaded or its length changes */
    const a = rows(t);
    if (!a) return undefined;
    let c = FIX.get(t);
    if (!c || c.a !== a || c.n !== a.length) {
      c = { a, n: a.length, m: new Map() };
      for (const r of a) {
        const k = String(key(t, r));
        if (!c.m.has(k)) c.m.set(k, r);
      }
      FIX.set(t, c);
    }
    return c.m.get(String(id));
  };
const lab = (t, id) => {
  const r = find(t, id),
    e = S[t];
  return r ? (e.lab ? r[e.lab] : `${LANG == 'ar' ? SINGT[t] : e.name.split(' ')[0]} #${key(t, r)}`) : '–';
};

/* ---- formatting ---- */
const MONEY = /amount|price|cost/;
const TONE = {
  Delivered: 'ok',
  Passed: 'ok',
  Paid: 'ok',
  Completed: 'ok',
  Approved: 'ok',
  Available: 'ok',
  Confirmed: 'info',
  Dispatched: 'info',
  'In transit': 'info',
  'On trip': 'info',
  Chilled: 'info',
  Frozen: 'info',
  Pending: 'warn',
  Partial: 'warn',
  Scheduled: 'warn',
  Unpaid: 'bad',
  Cancelled: 'bad',
  Failed: 'bad',
  Rejected: 'bad',
};
const tag = v => `<span class="tag ${TONE[v] || ''}">${esc(v)}</span>`;
const money = v =>
  Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* only ISO date-times get their 'T' replaced; text like SKU “MT-001” is left alone */
const isoDT = s => (/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s) ? s.replace('T', ' ') : s);
const plain = s => String(s).replace(/<[^>]*>/g, '');
const fmt = (t, f, v) => {
  const c = S[t].cols[f];
  if (v == null || v === '') return '–';
  if (!c) return esc(v);
  if (c.type == 'fk') return lk(c.arg, v);
  if (c.type == 'b') return v ? '<span class="yes">✓</span>' : '–';
  if (c.type == 'en') return tag(v);
  if (c.type == 'n' && MONEY.test(f)) return money(v);
  return esc(isoDT(String(v)));
};
const nice = (k, t) => {
  let s = k
    .replace(/_/g, ' ')
    .replace(/\bpo\b/g, 'PO')
    .replace(/\bsku\b/g, 'SKU');
  if (t && S[t].cols[k]?.type == 'fk') s = s.replace(/ id$/, '');
  return s;
};
const cls = (t, k) => (S[t].cols[k]?.type == 'n' ? 'num' : k == S[t].id ? 'id' : '');
const abtn = (a, l, i, c = '') =>
  `<button type="button" class="ib ${c}" data-a="${a}" title="${l}" aria-label="${l}">${ic(i, 16)}</button>`;
const toast = (m, err) => {
  const t = $('#toast');
  t.innerHTML = ic(err ? 'alert' : 'check', 18) + `<span>${esc(m)}</span>`;
  clearTimeout(t.h);
  clearTimeout(t.h2);
  t.className = err ? 'err' : ''; /* popover = top layer, so the toast stays above open dialogs */
  if (t.showPopover) {
    if (t.matches(':popover-open')) t.hidePopover();
    t.showPopover();
  }
  requestAnimationFrame(() => t.classList.add('show'));
  t.h = setTimeout(() => {
    t.classList.remove('show');
    t.h2 = setTimeout(() => t.hidePopover?.(), 250);
  }, 3400);
};
const close = async () => {
  const d = $('#dlg');
  if (
    d._dirty?.() &&
    !(await ask('You have unsaved changes. Discard them?', 'Discard', 1, 'Discard changes?'))
  )
    return;
  d._dirty = null;
  d.close();
};
const wire = () =>
  $('#dlg')
    .querySelectorAll('[data-x]')
    .forEach(b => (b.onclick = close));
function ask(msg, ok = 'Confirm', danger, title = 'Please confirm') {
  return new Promise(res => {
    const d = $('#cfm');
    d.innerHTML = `<div><h2 id="ct">${esc(title)}</h2><p class="msg" id="cm">${msg}</p><form method="dialog" class="foot"><button class="btn ghost" value="0" autofocus>Cancel</button><button class="btn${danger ? ' danger' : ''}" value="1">${esc(ok)}</button></form></div>`;
    d.returnValue = '';
    d.onclose = () => res(d.returnValue == '1');
    d.showModal();
  });
}

/* ---- generic table page ---- */
/* table card fills the space below the toolbar, so the page itself never scrolls and column names stay in view */
function fitTbl() {
  const c = document.querySelector('#tbl.flush');
  if (!c) return;
  const gap =
    parseFloat(getComputedStyle($('#view')).paddingBottom) + parseFloat(getComputedStyle(c).marginBottom);
  c.style.setProperty(
    '--tbl-h',
    Math.max(260, innerHeight - (c.getBoundingClientRect().top + scrollY) - gap) + 'px',
  );
  if (!c._sc) {
    c._sc = 1;
    c.addEventListener('scroll', () => c.classList.toggle('scrolled', c.scrollTop > 2), { passive: true });
  }
}
addEventListener('resize', fitTbl);
const SXC = new WeakMap(); /* row -> searchable text, so typing doesn't re-format every cell */
const PAGE = 80; /* rows drawn at first and per "load more" */
/* draw the rest of a long table in chunks as the reader scrolls (or presses the button) */
function lazyRows(box, R, rowHTML, q) {
  box._all = null;
  const foot = box.querySelector('#tmore'),
    tb = box.querySelector('tbody');
  if (!foot || !tb) return;
  let shown = tb.rows.length;
  const ar = LANG == 'ar',
    status = () => {
      foot.innerHTML = `<span>${ar ? `عرض ${shown} من ${R.length}` : `Showing ${shown} of ${R.length}`}</span><button type="button" class="btn ghost">${ar ? 'عرض المزيد' : 'Load more'}</button>`;
    },
    more = n => {
      if (shown >= R.length) return;
      const from = tb.rows.length;
      tb.insertAdjacentHTML('beforeend', R.slice(shown, shown + n).map(rowHTML).join(''));
      shown = tb.rows.length;
      if (q) for (let i = from; i < shown; i++) markQ(tb.rows[i], q);
      if (shown >= R.length) {
        box._io?.disconnect();
        foot.remove();
      } else {
        status();
        if (box._io) {
          box._io.unobserve(foot); /* look again: the footer may still be on screen */
          box._io.observe(foot);
        }
      }
    };
  status();
  foot.onclick = e => e.target.closest('button') && more(PAGE);
  box._all = () => more(R.length); /* printing needs every row */
  if (window.IntersectionObserver) {
    const scrolls = /auto|scroll/.test(getComputedStyle(box).overflowY);
    box._io = new IntersectionObserver(es => es[0].isIntersecting && more(PAGE), {
      root: scrolls ? box : null,
      rootMargin: '500px',
    });
    box._io.observe(foot);
  }
}
function entity(t, P = new URLSearchParams()) {
  const e = S[t];
  let sort = getSort(t);
  const hid = hidCols(t),
    cols = () => {
      const v = e.ks.filter(k => !hid.has(k));
      return v.length ? v : e.ks;
    };
  document.documentElement.dataset.dens = getDens();
  const DF = DATEF[t],
    flt = [...P].filter(([k]) => k != 'w' && e.cols[k]),
    wd = P.get('w') && CFG.w.find(x => x.id == P.get('w')),
    dv = P.get('dv'),
    sv = P.get('sv'),
    al = P.get('a') && ALERTS.find(x => x.id == P.get('a') && x.tbl == t),
    wk = wd && wd.t != 'fefo' && DS[wd.ds]?.tbl == t ? wd : null,
    keys = wk
      ? new Set(
          rowsOf(wk)
            .filter(
              r =>
                (dv == null || String(r[wk.dim] ?? '–') == dv) &&
                (sv == null || String(r[wk.by] ?? '–') == sv),
            )
            .map(r => String(r._k)),
        )
      : al
        ? new Set(al.rows().map(r => String(key(t, r))))
        : null,
    un = k => {
      const q = new URLSearchParams(P);
      q.delete(k);
      if (k == 'w') {
        q.delete('dv');
        q.delete('sv');
      }
      const x = q.toString();
      return `#/${t}${x ? '?' + x : ''}`;
    },
    chip = (l, k) => `<span class="chip">${l}<a href="${un(k)}" aria-label="Remove filter">×</a></span>`,
    chips =
      flt.length || keys
        ? `<div class="chips">${flt.map(([k, v]) => chip(`${esc(nice(k, t))}: ${plain(fmt(t, k, v))}`, k)).join('')}${keys ? (wk ? chip(`From dashboard: ${esc(wk.title)}${dv != null ? ' › ' + esc(dv) + (sv != null ? ' › ' + esc(sv) : '') : ''}`, 'w') : chip(`Alert: ${esc(al.title)}`, 'a')) : ''}</div>`
        : '';
  $('#view').innerHTML =
    `<div class="bar"><div class="search">${ic('search', 16)}<input id="q" type="search" placeholder="Search ${esc(e.name.toLowerCase())}…" aria-label="Search ${esc(e.name.toLowerCase())}"></div>${DF ? rangeHTML() : ''}<select id="srt" class="srt" aria-label="Sort by"><option value="">Sort by…</option>${e.ks.map(k => `<option value="${k}:1">${nice(k, t)} ↑</option><option value="${k}:-1">${nice(k, t)} ↓</option>`).join('')}</select>${toolsHTML(t, hid)}<button type="button" class="btn ghost" id="csv" title="Export CSV (current view)">${ic('download', 16)}CSV</button><span class="meta" id="cnt"></span><button class="btn" id="add">${ic('plus', 16)}Add ${esc(e.name.toLowerCase())}</button></div>${chips}<div class="card flush" id="tbl"></div>`;
  const draw = () => {
    setSort(t, sort);
    $('#srt').value = sort.k ? sort.k + ':' + sort.d : '';
    const q = $('#q').value.toLowerCase().trim(),
      all = rows(t),
      vis = cols();
    const sig = vis.join(),
      stext = r => {
        let c = SXC.get(r);
        if (!c || c.s != sig) {
          c = { s: sig, t: vis.map(k => plain(fmt(t, k, r[k]))).join(' ').toLowerCase() };
          SXC.set(r, c);
        }
        return c.t;
      };
    let R = all.filter(
      r =>
        (!keys || keys.has(String(key(t, r)))) &&
        flt.every(([k, v]) => String(r[k]) == v) &&
        (!DF || inR(r[DF])) &&
        (!q || stext(r).includes(q)),
    );
    if (sort.k && !e.ks.includes(sort.k)) sort = { k: null, d: 1 };
    if (sort.k) {
      const v = r =>
        e.cols[sort.k]?.type == 'n' || sort.k == e.id
          ? Number(r[sort.k])
          : plain(fmt(t, sort.k, r[sort.k])).toLowerCase();
      const SK = new Map(R.map(r => [r, v(r)]));
      R = [...R].sort((a, b) => {
        const x = SK.get(a),
          y = SK.get(b);
        return (x < y ? -1 : x > y ? 1 : 0) * sort.d;
      });
    }
    CSVR = { t, R, vis };
    $('#cnt').textContent =
      q || flt.length || keys || (DF && rng())
        ? `${R.length} of ${all.length}`
        : `${all.length} record${all.length == 1 ? '' : 's'}`;
    const rowHTML = r => `<tr>${vis.map(k => `<td class="${cls(t, k)}" data-l="${L(nice(k, t))}">${k == (e.lab || e.id) && e.auto && r[k] != null ? lk(t, key(t, r), r[k]) : fmt(t, k, r[k])}</td>`).join('')}<td class="act" data-k="${key(t, r)}">${t == 'Purchase_Order' ? abtn('v', 'View details', 'eye') : ''}${abtn('e', 'Edit', 'edit')}${abtn('d', 'Delete', 'trash', 'd')}</td></tr>`;
    $('#tbl')._io?.disconnect();
    $('#tbl').innerHTML = R.length
      ? `<table><caption class="sr">${esc(e.name)}</caption><thead><tr>${vis.map(k => `<th class="${cls(t, k)}${sort.k == k ? (sort.d > 0 ? ' asc' : ' desc') : ''}" data-s="${k}" tabindex="0" aria-sort="${sort.k == k ? (sort.d > 0 ? 'ascending' : 'descending') : 'none'}">${nice(k, t)}</th>`).join('')}<th class="act"></th></tr></thead><tbody>${R.slice(0, PAGE).map(rowHTML).join('')}</tbody></table>${R.length > PAGE ? '<div class="tmore" id="tmore"></div>' : ''}`
      : `<div class="empty">${ic('inbox', 34)}<p>${all.length ? 'No records match.' : `No ${esc(e.name.toLowerCase())} yet.`}</p>${all.length ? '' : `<button class="btn" data-a="add">${ic('plus', 16)}Add the first one</button>`}</div>`;
    $('#tbl').classList.toggle('rowlink', e.auto && R.length > 0);
    markQ($('#tbl'), q);
    lazyRows($('#tbl'), R, rowHTML, q);
    fitTbl();
  };
  $('#srt').onchange = ev => {
    const [k, d] = ev.target.value.split(':');
    sort = k ? { k, d: +d } : { k: null, d: 1 };
    draw();
  };
  if (DF) rangeWire(draw);
  draw();
  wireTools(t, hid, draw);
  let qt;
  $('#q').oninput = () => {
    clearTimeout(qt);
    rows(t).length > 300 ? (qt = setTimeout(draw, 140)) : draw();
  };
  $('#add').onclick = () => form(t);
  $('#tbl').onclick = ev => {
    const s = ev.target.closest('th[data-s]');
    if (s) {
      const k = s.dataset.s;
      sort = sort.k == k ? { k, d: -sort.d } : { k, d: 1 };
      return draw();
    }
    if (!ev.target.closest('a,button,[data-a]')) {
      const tr = ev.target.closest('tbody tr'),
        rk = tr?.querySelector('td.act')?.dataset.k;
      if (rk != null && e.auto && !String(getSelection())) {
        location.hash = '#/' + t + '/' + encodeURIComponent(rk);
      }
      return;
    }
    const b = ev.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a == 'add') return form(t);
    const k = b.closest('td').dataset.k;
    a == 'e' ? form(t, find(t, k)) : a == 'd' ? del(t, k) : po(k);
  };
  $('#tbl').onkeydown = ev => {
    if ((ev.key == 'Enter' || ev.key == ' ') && ev.target.matches('th[data-s]')) {
      ev.preventDefault();
      ev.target.click();
    }
  };
}

/* preset: values already filled in and locked on a new record, e.g. { po_id: 5 } */
function form(t, r, preset = {}) {
  const e = S[t],
    isNew = !r;
  r = r || { ...preset };
  const fields = Object.entries(e.cols)
    .map(([f, c]) => {
      const v = r[f],
        dis = c.ro || f in preset || (!isNew && !e.auto && e.pk.includes(f)),
        L = nice(f, t) + (c.req ? '<sup aria-hidden="true">*</sup>' : ''),
        a = `id="f_${f}" ${dis ? 'disabled' : ''} ${c.req ? 'aria-required="true"' : ''}`;
      if (c.type == 'b')
        return `<label class="ck"><input type="checkbox" ${a} ${v ? 'checked' : ''}><span>${L}</span></label>`;
      let h;
      if (c.type == 'fk') {
        const pk = S[c.arg].pk[0];
        h = `<select ${a}><option value="">Select…</option>${rows(c.arg)
          .filter(x => !c.uniq || x[pk] == v || !rows(t).some(y => y[f] == x[pk]))
          /* adding to an existing order: leave out items it already has */
          .filter(
            x =>
              !(t == 'PurchaseOrderItems' && f == 'item_id' && preset.po_id != null) ||
              !rows(t).some(y => y.po_id == preset.po_id && y.item_id == x[pk]),
          )
          .map(
            x =>
              `<option value="${x[pk]}" ${x[pk] == v ? 'selected' : ''}>${esc(lab(c.arg, x[pk]))}</option>`,
          )
          .join('')}</select>`;
      } else if (c.type == 'en')
        h = `<select ${a}><option value="">Select…</option>${c.arg
          .split('|')
          .map(o => `<option value="${o}" ${o == v ? 'selected' : ''}>${o}</option>`)
          .join('')}</select>`;
      else
        h = `<input ${a} type="${{ n: 'number', d: 'date', dt: 'datetime-local', e: 'email' }[c.type] || 'text'}" ${c.type == 'n' ? 'step="any" min="0"' : ''} value="${esc(v)}">`;
      return `<label>${L}${h}</label>`;
    })
    .join('');
  $('#dlg').innerHTML =
    `<div><div class="dh"><h2 id="dt">${isNew ? 'Add' : 'Edit'} ${esc(e.name.toLowerCase())}</h2><button type="button" class="ib" data-x aria-label="Close">${ic('x', 18)}</button></div><form id="frm" novalidate><div class="grid">${fields}</div><div class="foot"><span class="hint"><sup>*</sup> Required</span><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn">${isNew ? 'Add record' : 'Save changes'}</button></div></form></div>`;
  $('#dlg').showModal();
  wire();
  $('#dlg').querySelector('.grid input:not(:disabled),.grid select:not(:disabled)')?.focus();
  if (t == 'Return') {
    const sync = () => {
      const b = find('Inventory_Batch', $('#f_batch_id').value);
      $('#f_item_id').value = b ? b.item_id : '';
    };
    $('#f_batch_id').onchange = sync;
    sync();
  }
  if (t == 'PurchaseOrderItems' && isNew)
    $('#f_item_id').onchange = () => {
      const s = rows('SupplierItems')
        .filter(x => x.item_id == $('#f_item_id').value)
        .sort((a, b) => b.is_preferred - a.is_preferred)[0];
      if (s && !$('#f_unit_price').value) $('#f_unit_price').value = s.unit_cost;
    };
  {
    const fr = $('#frm'),
      snap = () => [...fr.elements].map(x => (x.type == 'checkbox' ? x.checked : x.value)).join('\u0001'),
      s0 = snap();
    $('#dlg')._dirty = () => snap() !== s0;
  }
  $('#frm').onsubmit = async ev => {
    ev.preventDefault();
    const o = { ...r };
    for (const f in e.cols) {
      const c = e.cols[f],
        el = $('#f_' + f);
      let v = c.type == 'b' ? +el.checked : el.value;
      if (v !== '' && (c.type == 'fk' || c.type == 'n')) v = Number(v);
      o[f] = v === '' ? null : v;
    }
    if (t == 'Return') o.item_id = find('Inventory_Batch', o.batch_id)?.item_id ?? null;
    const bad = (m, f) => {
      toast(m, 1);
      const el = f && $('#f_' + f);
      if (el) {
        const l = el.closest('label');
        l.classList.add('err');
        el.setAttribute('aria-invalid', 'true');
        el.focus();
        el.addEventListener(
          'input',
          () => {
            l.classList.remove('err');
            el.removeAttribute('aria-invalid');
          },
          { once: true },
        );
      }
    };
    for (const f in e.cols) {
      const c = e.cols[f];
      if (c.req && o[f] == null) return bad(`Please fill in “${nice(f, t)}”.`, f);
      if (c.uniq && o[f] != null && rows(t).some(y => y !== r && y[f] == o[f]))
        return bad(`“${nice(f, t)}” must be unique — ${o[f]} already exists.`, f);
    }
    if (isNew && !e.auto && rows(t).some(y => key(t, y) == key(t, o)))
      return bad('This combination already exists.');
    if (
      t == 'Inventory_Batch' &&
      o.expiry_date &&
      o.received_at &&
      o.expiry_date < o.received_at.slice(0, 10)
    )
      return bad('Expiry date cannot be before the received date.', 'expiry_date');
    if (t == 'Delivery') {
      const per = rows('PurchaseOrderItems').some(
          l => l.po_id == o.po_id && find('Item', l.item_id)?.is_perishable,
        ),
        v = find('Delivery_Vehicle', o.vehicle_id);
      if (
        per &&
        v &&
        !v.has_refrigeration &&
        !(await ask(
          'This order has perishable items but the vehicle has no refrigeration. Save anyway?',
          'Save anyway',
          0,
          'No refrigeration',
        ))
      )
        return;
    }
    try {
      await call(isNew ? 'POST' : 'PUT', isNew ? `/api/${t}` : `/api/${t}/${key(t, r)}`, o);
      await loadAll();
      $('#dlg')._dirty = null;
      close();
      toast(isNew ? 'Record added' : 'Changes saved');
      go();
    } catch (x) {
      bad(x.message);
    }
  };
}

async function del(t, k, name) {
  const refs = [];
  for (const T in S)
    for (const f in S[T].cols) {
      const c = S[T].cols[f];
      if (c.type == 'fk' && c.arg == t) {
        const n = rows(T).filter(x => x[f] == k).length;
        if (n) refs.push(`${n} in ${S[T].name.toLowerCase()}`);
      }
    }
  if (refs.length) return toast('Can’t delete: still used by ' + refs.join(', ') + '.', 1);
  if (!(await ask(`Delete “${esc(name || lab(t, k))}”? This can’t be undone.`, 'Delete record', 1, 'Delete record?')))
    return;
  try {
    await call('DELETE', `/api/${t}/${k}`);
    await loadAll();
    toast('Record deleted');
    go();
  } catch (x) {
    toast(x.message, 1);
  }
}

/* ---- purchase order detail ---- */
const STEPS = ['Pending', 'Confirmed', 'Dispatched', 'Delivered'];
const steps = s => {
  if (s == 'Cancelled') return `<div style="margin-bottom:16px">${tag('Cancelled')}</div>`;
  const i = STEPS.indexOf(s);
  return `<ol class="steps" aria-label="Order progress">${STEPS.map((x, j) => `<li class="${j < i || (j == i && s == 'Delivered') ? 'done' : j == i ? 'now' : ''}"${j == i ? ' aria-current="step"' : ''}><i>${j < i || (j == i && s == 'Delivered') ? '✓' : ''}</i>${x}</li>`).join('')}</ol>`;
};
function po(k) {
  const p = find('Purchase_Order', k),
    b = find('Branches', p.branch_id),
    L = rows('PurchaseOrderItems').filter(l => l.po_id == k),
    d = rows('Delivery').find(x => x.po_id == k),
    iv = rows('Invoice').find(x => x.po_id == k),
    R = rows('Return').filter(x => x.po_id == k);
  const kv = (a, v) => `<span>${a}</span><b>${v}</b>`,
    tb = (h, B) =>
      `<table><thead><tr>${h.map(x => (x[0] == '>' ? `<th class="num">${x.slice(1)}</th>` : `<th>${x}</th>`)).join('')}</tr></thead><tbody>${B}</tbody></table>`;
  $('#dlg').innerHTML =
    `<div><div class="dh"><h2 id="dt">Purchase order #${k}</h2><button type="button" class="ib" data-x aria-label="Close">${ic('x', 18)}</button></div>${steps(p.order_status)}
 <div class="kv">${kv('Restaurant', esc(lab('Restaurants', b.restaurant_id)))}${kv('Branch', esc(b.branch_name))}${kv('Warehouse', esc(lab('Warehouse', p.warehouse_id)))}${kv('Status', tag(p.order_status))}${kv('Ordered', fmt('Purchase_Order', 'order_date', p.order_date))}${kv('Total (EGP)', fmt('Purchase_Order', 'total_amount', p.total_amount))}</div>
 <div class="card"><h3>Items</h3>${L.length ? tb(['Item', '>Qty', '>Unit price', '>Line total'], L.map(l => `<tr><td>${esc(lab('Item', l.item_id))}</td><td class="num">${l.quantity_ordered}</td><td class="num">${money(l.unit_price)}</td><td class="num">${money(l.quantity_ordered * l.unit_price)}</td></tr>`).join('')) : '<div class="empty">No items yet.</div>'}</div>
 <div class="card"><h3>Delivery</h3>${d ? `<div class="kv">${kv('Status', tag(d.delivery_status))}${kv('Driver', esc(lab('Driver', d.driver_id)))}${kv('Vehicle', esc(lab('Delivery_Vehicle', d.vehicle_id)))}${kv('Temperature check', d.temp_check_ok ? tag('Passed') : 'Not recorded')}</div>` : '<div class="empty">Not dispatched yet.</div>'}</div>
 <div class="card"><h3>Invoice</h3>${iv ? `<div class="kv">${kv('Net amount', money(iv.net_amount))}${kv('Due', iv.due_date || '–')}${kv('Payment', tag(iv.payment_status))}</div>` : '<div class="empty">Not invoiced yet.</div>'}</div>
 <div class="card"><h3>Returns</h3>${R.length ? tb(['Item', '>Qty', 'Reason', 'Status'], R.map(x => `<tr><td>${esc(lab('Item', x.item_id))}</td><td class="num">${x.quantity_returned}</td><td>${esc(x.return_reason)}</td><td>${tag(x.return_status)}</td></tr>`).join('')) : '<div class="empty">No returns.</div>'}</div>
 <div class="foot"><button class="btn ghost" data-x>Close</button></div></div>`;
  $('#dlg').showModal();
  wire();
  lbl($('#dlg'));
}

/* ---- platform: date range, global search (Ctrl+K), print, shell wiring ---- */
Object.assign(P, {
  globe: 'M12 22a10 10 0 100-20 10 10 0 000 20zM2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20',
  printer: 'M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z',
});
const DATEF = {
  Purchase_Order: 'order_date',
  Invoice: 'issue_date',
  Inventory_Batch: 'received_at',
  Return: 'created_at',
  Delivery: 'dispatched_at',
  Restaurants: 'created_at',
};
const PERS = [
  ['all', 'All time'],
  [30, 'Last 30 days'],
  [90, 'Last 90 days'],
  [180, 'Last 6 months'],
  [365, 'Last 12 months'],
  ['custom', 'Custom range…'],
];
const rng = () =>
  CFG.per == 'custom'
    ? [CFG.from || '', CFG.to || '9999-12-31']
    : CFG.per != 'all'
      ? [new Date(Date.now() - CFG.per * 864e5).toISOString().slice(0, 10), '9999-12-31']
      : null;
const inR = d => {
  const r = rng();
  if (!r || !d) return true;
  const x = String(d).slice(0, 10);
  return x >= r[0] && x <= r[1];
};
const perText = () =>
  CFG.per == 'custom'
    ? `${CFG.from || '…'} → ${CFG.to || '…'}`
    : L(PERS.find(p => p[0] == CFG.per)?.[1] || 'All time');
const rangeHTML = () =>
  `<label class="inl">Period<select id="per">${PERS.map(([a, b]) => `<option value="${a}" ${a == CFG.per ? 'selected' : ''}>${b}</option>`).join('')}</select></label><span class="cr" id="cr" ${CFG.per == 'custom' ? '' : 'hidden'}><label class="inl">From<input type="date" id="rf" value="${esc(CFG.from || '')}" max="${esc(CFG.to || '')}"></label><label class="inl">To<input type="date" id="rt" value="${esc(CFG.to || '')}" min="${esc(CFG.from || '')}"></label></span>`;
const rangeWire = cb => {
  const sv = () => {
    CFG.from = $('#rf').value;
    CFG.to = $('#rt').value;
    $('#rt').min = CFG.from;
    $('#rf').max = CFG.to;
    saveCfg();
    cb();
  };
  $('#per').onchange = e => {
    CFG.per = e.target.value;
    $('#cr').hidden = CFG.per != 'custom';
    saveCfg();
    cb();
  };
  $('#rf').onchange = sv;
  $('#rt').onchange = sv;
};

/* global search */
let IDX = null,
  CUR = 0,
  FLAT = [];
const ssub = (t, r) =>
  t == 'Purchase_Order'
    ? [
        ctx(r.po_id).R,
        lab('Branches', r.branch_id),
        L(r.order_status),
        String(r.order_date || '').slice(0, 10),
      ].join(' · ')
    : t == 'Item'
      ? [r.sku_code, find('Category', r.category_id)?.category_name].filter(Boolean).join(' · ')
      : t == 'Supplier'
        ? [r.city, r.rating != null ? '★ ' + r.rating : ''].filter(Boolean).join(' · ')
        : r.contact_email || '';
const sidx = () =>
  IDX ||
  (IDX = [
    ['Restaurants', 'Restaurants'],
    ['Purchase_Order', 'Orders'],
    ['Item', 'Items'],
    ['Supplier', 'Suppliers'],
  ].map(([t, g]) => ({
    t,
    g,
    R: rows(t).map(r => {
      const id = key(t, r),
        label = lab(t, id),
        sub = ssub(t, r);
      return {
        label,
        sub,
        icon: IC[t],
        href: `#/${t}/${encodeURIComponent(id)}`,
        l: label.toLowerCase(),
        hay: (
          label +
          ' #' +
          id +
          ' ' +
          S[t].ks.map(k => plain(fmt(t, k, r[k]))).join(' ') +
          ' ' +
          sub
        ).toLowerCase(),
      };
    }),
  })));
const gsearch = q => {
  const tk = q
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!tk.length) return [];
  const G = sidx()
    .map(g => ({
      g: g.g,
      items: g.R.filter(x => tk.every(w => x.hay.includes(w)))
        .map(x => [x.l.startsWith(tk[0]) ? 0 : x.l.includes(tk[0]) ? 1 : 2, x])
        .sort((a, b) => a[0] - b[0])
        .slice(0, 5)
        .map(o => o[1]),
    }))
    .filter(g => g.items.length);
  const pg = [
    ['Dashboard', '#/', 'dash', 'dashboard'],
    ...Object.keys(S).map(t => [S[t].name, '#/' + t, t.replace(/_/g, ' '), IC[t]]),
    ...(SHOW_DOCS ? [['ERD & data dictionary', '#/docs', 'docs', 'book']] : []),
  ]
    .filter(([n, , en]) => tk.every(w => (n + ' ' + en).toLowerCase().includes(w)))
    .slice(0, 4)
    .map(([n, h, , i]) => ({ label: n, sub: '', icon: i, href: h }));
  return pg.length ? [...G, { g: 'Pages', items: pg }] : G;
};
function cdraw() {
  const q = $('#cq').value,
    G = q.trim() ? gsearch(q) : [];
  FLAT = [];
  CUR = 0;
  let h = '';
  if (!q.trim())
    h = '<li class="cn" role="presentation">Type to search restaurants, orders, items and suppliers.</li>';
  else if (!G.length) h = '<li class="cn" role="presentation">No results found.</li>';
  G.forEach(g => {
    h += `<li class="gh" role="presentation">${g.g}</li>`;
    g.items.forEach(x => {
      const i = FLAT.push(x) - 1;
      h += `<li role="option" id="co${i}" data-i="${i}" aria-selected="${i == 0}">${ic(x.icon || 'search', 16)}<span class="ct">${esc(x.label)}</span><small>${esc(x.sub)}</small></li>`;
    });
  });
  $('#cl').innerHTML = h;
  $('#cq').setAttribute('aria-activedescendant', FLAT.length ? 'co0' : '');
  $('#cs').textContent = q.trim() && FLAT.length ? FLAT.length + ' results' : '';
}
const cpick = i => {
  CUR = (i + FLAT.length) % FLAT.length;
  document
    .querySelectorAll('#cl [role=option]')
    .forEach(o => o.setAttribute('aria-selected', o.dataset.i == CUR));
  $('#cq').setAttribute('aria-activedescendant', 'co' + CUR);
  $('#co' + CUR)?.scrollIntoView?.({ block: 'nearest' });
};
const cgo = i => {
  const x = FLAT[i];
  if (!x) return;
  $('#cmdk').close();
  location.hash = x.href;
};
function cmdk() {
  const d = $('#cmdk');
  if (d.open) return d.close();
  menu(false);
  $('#cq').value = '';
  cdraw();
  d.showModal();
  $('#cq').focus();
}

/* shell wiring: language, print, shortcuts */
const setLang = () => {
  try {
    localStorage.setItem('nk-lang', LANG == 'ar' ? 'en' : 'ar');
  } catch (e) {}
  location.reload();
};
let _pt;
function initPlatform() {
  $('#gsh').innerHTML = ic('search', 20);
  $('#pr').innerHTML = ic('printer', 20);
  $('#gsh').onclick = cmdk;
  $('#pr').onclick = () => window.print();
  addEventListener('beforeprint', () => document.getElementById('tbl')?._all?.());
  $('#sk').onclick = () => $('#view').focus();
  document.body.insertAdjacentHTML(
    'beforeend',
    `<dialog id="cmdk" class="cmd" aria-label="Global search"><div><div class="cin">${ic('search', 18)}<input id="cq" type="text" role="combobox" aria-expanded="true" aria-controls="cl" aria-autocomplete="list" aria-label="Global search" placeholder="Search restaurants, orders, items, suppliers…" autocomplete="off" spellcheck="false"></div><ul id="cl" role="listbox" aria-label="Results"></ul><div class="chint">↑↓ navigate · Enter open · Esc close</div><div id="cs" class="sr" role="status" aria-live="polite"></div></div></dialog>`,
  );
  const d = $('#cmdk');
  d.addEventListener('click', e => {
    if (e.target === d) d.close();
  });
  $('#cq').oninput = cdraw;
  $('#cq').onkeydown = e => {
    const k = e.key;
    if (k == 'ArrowDown') {
      e.preventDefault();
      cpick(CUR + 1);
    } else if (k == 'ArrowUp') {
      e.preventDefault();
      cpick(CUR - 1);
    } else if (k == 'Enter') {
      e.preventDefault();
      cgo(CUR);
    } else if (k == 'Home' && FLAT.length) {
      e.preventDefault();
      cpick(0);
    } else if (k == 'End' && FLAT.length) {
      e.preventDefault();
      cpick(FLAT.length - 1);
    }
  };
  $('#cl').onclick = e => {
    const o = e.target.closest('[role=option]');
    if (o) cgo(+o.dataset.i);
  };
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && (e.code == 'KeyK' || e.key.toLowerCase() == 'k')) {
      e.preventDefault();
      cmdk();
    }
    if (e.key == 'Escape' && $('#nav').classList.contains('open')) {
      menu(false);
      $('#mb').focus();
    }
  });
  addEventListener('beforeprint', () => {
    const h = document.documentElement;
    _pt = h.dataset.theme;
    h.dataset.theme = 'light';
    document.querySelectorAll('dialog[open]').forEach(d => d.close());
    menu(false);
    mountCharts(1);
    CH.forEach(c => {
      try {
        c.resize();
      } catch (e) {}
    });
    $('#ph').innerHTML =
      `<img class="phl" src="img/logo-mark.png" alt="" width="34" height="34"><b>NileKitchen Supply</b> · ${esc($('#title').textContent)}<br><small>${L('Period')}: ${esc(perText())} · ${L('Restaurant')}: ${esc(CFG.rest ? lab('Restaurants', CFG.rest) : L('All restaurants'))} · ${L('Printed')}: ${new Date().toLocaleString(LANG == 'ar' ? 'ar-EG-u-nu-latn' : undefined)}</small>`;
  });
  addEventListener('afterprint', () => {
    const h = document.documentElement;
    _pt ? (h.dataset.theme = _pt) : delete h.dataset.theme;
    mountCharts(1);
  });
  matchMedia('print').addEventListener?.('change', e => {
    if (e.matches)
      CH.forEach(c => {
        try {
          c.resize();
        } catch (x) {}
      });
  });
  if (LANG == 'ar') {
    trN(document.body);
    new MutationObserver(ms =>
      ms.forEach(m => {
        m.addedNodes.forEach(trN);
        if (m.type == 'characterData') trN(m.target);
      }),
    ).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
}

/* ---- linked values, breadcrumbs, record detail view ---- */
const lk = (t, id, txt) => {
  const r = find(t, id);
  return r
    ? `<a class="lk" href="#/${t}/${encodeURIComponent(id)}">${esc(txt == null || txt === '' ? lab(t, id) : txt)}</a>`
    : '–';
};
const lbl = root =>
  root.querySelectorAll('table').forEach(t => {
    t.querySelectorAll('thead th').forEach(x => x.setAttribute('scope', 'col'));
    const h = [...t.querySelectorAll('thead th')].map(x => x.textContent.trim());
    t.querySelectorAll('tbody tr').forEach(tr =>
      [...tr.children].forEach((td, i) => {
        if (!td.dataset.l) td.dataset.l = L(h[i] || '');
      }),
    );
  });
const bcrumb = a => {
  $('#bc').innerHTML = a
    .map((x, i) =>
      i == a.length - 1
        ? `<span aria-current="page">${esc(x[0])}</span>`
        : x[1]
          ? `<a href="${x[1]}">${esc(x[0])}</a>`
          : `<span>${esc(x[0])}</span>`,
    )
    .join('<i aria-hidden="true">›</i>');
};
const sum = (A, f) => A.reduce((s, x) => s + Number(x[f] || 0), 0);
const STAT = {
  Supplier: id => {
    const B = rows('Inventory_Batch').filter(b => b.supplier_id == id),
      I = rows('Invoice').filter(i => i.supplier_id == id);
    return [
      ['Items supplied', rows('SupplierItems').filter(s => s.supplier_id == id).length],
      ['Batches', B.length],
      ['Units in stock', sum(B, 'quantity_available')],
      ['Invoiced (EGP)', money(sum(I, 'net_amount'))],
      [
        'Unpaid (EGP)',
        money(
          sum(
            I.filter(i => i.payment_status != 'Paid'),
            'net_amount',
          ),
        ),
      ],
    ];
  },
  Restaurants: id => {
    const br = rows('Branches')
        .filter(b => b.restaurant_id == id)
        .map(b => b.branch_id),
      O = rows('Purchase_Order').filter(o => br.includes(o.branch_id));
    return [
      ['Branches', br.length],
      ['Orders', O.length],
      ['Order value (EGP)', money(sum(O, 'total_amount'))],
    ];
  },
  Warehouse: id => {
    const B = rows('Inventory_Batch').filter(b => b.warehouse_id == id);
    return [
      ['Batches', B.length],
      ['Units in stock', sum(B, 'quantity_available')],
      ['Orders served', rows('Purchase_Order').filter(o => o.warehouse_id == id).length],
    ];
  },
};
/* order whose item lines are in edit mode; leaving the page ends it */
let itemEdit = null;
addEventListener('hashchange', () => (itemEdit = null));
function detail(t, k) {
  const e = S[t],
    r = find(t, k),
    st = STAT[t]?.(k) || [],
    rel = [];
  for (const T in S)
    for (const f in S[T].cols) {
      const c = S[T].cols[f];
      if (c.type == 'fk' && c.arg == t) {
        const R = rows(T).filter(x => x[f] == k);
        /* an order always gets its items card, even when empty, so items can be added */
        if (R.length || (t == 'Purchase_Order' && T == 'PurchaseOrderItems')) rel.push([T, f, R]);
      }
    }
  const sect = ([T, f, R]) => {
    const E = S[T],
      cols = E.ks.filter(c => c != f && c != E.id).slice(0, 6),
      isItems = t == 'Purchase_Order' && T == 'PurchaseOrderItems',
      canChange = isItems && ['Pending', 'Confirmed'].includes(r.order_status),
      editing = canChange && R.length > 0 && itemEdit == k,
      head = `<h3>${esc(E.name)}<small>${R.length} record${R.length == 1 ? '' : 's'} · via ${nice(f, T)}</small></h3>`,
      top = canChange
        ? `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px">${head}<div style="display:flex;gap:8px"><button type="button" class="btn" data-a="ai">${ic('plus', 16)}Add item</button>${R.length ? `<button type="button" class="btn ghost" data-a="ei" aria-pressed="${editing}">${ic(editing ? 'check' : 'edit', 16)}${editing ? 'Done' : 'Edit items'}</button>` : ''}</div></div>`
        : head;
    if (!R.length) return `<div class="card">${top}<div class="empty">No items yet.</div></div>`;
    return `<div class="card">${top}<table><thead><tr>${E.auto ? '<th>Record</th>' : ''}${cols.map(c => `<th class="${cls(T, c)}">${nice(c, T)}</th>`).join('')}${editing ? '<th class="act"></th>' : ''}</tr></thead><tbody>${R.slice(
      0,
      isItems ? R.length : 8,
    )
      .map(
        x =>
          `<tr>${E.auto ? `<td>${lk(T, key(T, x), lab(T, key(T, x)))}</td>` : ''}${cols.map(c => `<td class="${cls(T, c)}">${fmt(T, c, x[c])}</td>`).join('')}${editing ? `<td class="act" data-k="${key(T, x)}">${abtn('ie', 'Edit', 'edit')}${abtn('id', 'Delete', 'trash', 'd')}</td>` : ''}</tr>`,
      )
      .join(
        '',
      )}</tbody></table>${!isItems && R.length > 8 ? `<p class="more"><a class="lk" href="#/${T}?${f}=${encodeURIComponent(k)}">View all ${R.length} →</a></p>` : ''}</div>`;
  };
  $('#view').innerHTML =
    `<div id="dtl"><div class="bar"><a class="btn ghost" href="#/${t}">${ic('left', 16)}Back to ${esc(e.name.toLowerCase())}</a><span class="tools">${t == 'Purchase_Order' ? `<button class="btn ghost" data-a="v">${ic('eye', 16)}Order summary</button>` : ''}<button class="btn ghost" data-a="e">${ic('edit', 16)}Edit</button><button class="btn danger" data-a="d">${ic('trash', 16)}Delete</button></span></div>
 ${st.length ? `<div class="stats dstats">${st.map(([a, b]) => `<div><b>${b}</b><span>${a}</span></div>`).join('')}</div>` : ''}
 <div class="card"><h3>Details</h3><div class="kv">${e.ks.map(f => `<span>${nice(f, t)}</span><b>${fmt(t, f, r[f])}</b>`).join('')}</div></div>${rel.map(sect).join('')}</div>`;
  $('#dtl').onclick = async ev => {
    const b = ev.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a == 'ai') return form('PurchaseOrderItems', null, { po_id: r.po_id });
    if (a == 'ei') {
      itemEdit = itemEdit == k ? null : k;
      return go();
    }
    if (a == 'ie' || a == 'id') {
      const ik = b.closest('td').dataset.k,
        line = find('PurchaseOrderItems', ik);
      return a == 'ie' ? form('PurchaseOrderItems', line) : del('PurchaseOrderItems', ik, lab('Item', line.item_id));
    }
    a == 'e' ? form(t, r) : a == 'v' ? po(k) : await del(t, k);
  };
}

/* ---- dashboard: customizable analytics (widgets saved per browser in localStorage) ---- */
Object.assign(P, {
  left: 'M19 12H5M12 19l-7-7 7-7',
  right: 'M5 12h14M12 5l7 7-7 7',
  copy: 'M9 9h11v11H9zM5 15H4a1 1 0 01-1-1V4a1 1 0 011-1h10a1 1 0 011 1v1',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  reset: 'M3 12a9 9 0 109-9 9 9 0 00-6.4 2.6L3 8M3 3v5h5',
});
const MON = d => (d ? String(d).slice(0, 7) : null),
  TIME = new Set(['Month']),
  PAL = 8,
  DK = 'nk-dash',
  IDS = {
    Orders: 'clipboard',
    Lines: 'list',
    Invoices: 'wallet',
    Stock: 'layers',
    Deliveries: 'truck',
    Returns: 'undo',
  };
const expB = d => {
  if (!d) return 'No expiry';
  const n = Math.ceil((new Date(d) - new Date()) / 864e5);
  return n < 0 ? 'Expired' : n <= 30 ? 'Within 30 days' : n <= 90 ? '31–90 days' : 'Over 90 days';
};
const ctx = id => {
  const p = find('Purchase_Order', id) || {},
    b = find('Branches', p.branch_id) || {};
  return { p, b, r: b.restaurant_id, R: lab('Restaurants', b.restaurant_id) };
};
/* Datasets: d = dimensions you can group/filter by, num = numeric fields [label, isMoney]. Rows are flattened across the joins. */
const DS = {
  Orders: {
    n: 'Purchase orders',
    u: 'Orders',
    d: 'Status,Restaurant,Branch,City,Warehouse,Month'.split(','),
    num: { Amount: ['Order value', 1] },
    get: () =>
      rows('Purchase_Order').map(o => {
        const { b, r, R } = ctx(o.po_id);
        return {
          _d: o.order_date,
          _r: r,
          Status: o.order_status,
          Restaurant: R,
          Branch: lab('Branches', o.branch_id),
          City: b.city || '–',
          Warehouse: lab('Warehouse', o.warehouse_id),
          Month: MON(o.order_date),
          Amount: o.total_amount,
        };
      }),
  },
  Lines: {
    n: 'Order lines (items sold)',
    u: 'Lines',
    d: 'Item,Category,Storage,Restaurant,Month'.split(','),
    num: { Quantity: ['Quantity'], Revenue: ['Line value', 1] },
    get: () =>
      rows('PurchaseOrderItems').map(l => {
        const { p, r, R } = ctx(l.po_id),
          it = find('Item', l.item_id) || {},
          c = find('Category', it.category_id) || {};
        return {
          _d: p.order_date,
          _r: r,
          Item: lab('Item', l.item_id),
          Category: c.category_name || '–',
          Storage: c.storage_type || '–',
          Restaurant: R,
          Month: MON(p.order_date),
          Quantity: l.quantity_ordered,
          Revenue: l.quantity_ordered * l.unit_price,
        };
      }),
  },
  Invoices: {
    n: 'Invoices',
    u: 'Invoices',
    d: 'Payment,Supplier,Restaurant,Month'.split(','),
    num: { Amount: ['Net amount', 1] },
    get: () =>
      rows('Invoice').map(i => {
        const { r, R } = ctx(i.po_id);
        return {
          _d: i.issue_date,
          _r: r,
          Payment: i.payment_status,
          Supplier: lab('Supplier', i.supplier_id),
          Restaurant: R,
          Month: MON(i.issue_date),
          Amount: i.net_amount,
        };
      }),
  },
  Stock: {
    n: 'Inventory batches',
    u: 'Batches',
    d: 'Warehouse,Item,Category,Storage,Supplier,Expiry,Month'.split(','),
    num: { Quantity: ['Units in stock'], Value: ['Stock value (at supplier cost)', 1] },
    get: () =>
      rows('Inventory_Batch').map(b => {
        const it = find('Item', b.item_id) || {},
          c = find('Category', it.category_id) || {},
          sc = rows('SupplierItems').find(s => s.supplier_id == b.supplier_id && s.item_id == b.item_id);
        return {
          _d: b.received_at,
          Warehouse: lab('Warehouse', b.warehouse_id),
          Item: lab('Item', b.item_id),
          Category: c.category_name || '–',
          Storage: c.storage_type || '–',
          Supplier: lab('Supplier', b.supplier_id),
          Expiry: expB(b.expiry_date),
          Month: MON(b.received_at),
          Quantity: b.quantity_available,
          Value: sc ? b.quantity_available * sc.unit_cost : null,
        };
      }),
  },
  Deliveries: {
    n: 'Deliveries',
    u: 'Deliveries',
    d: ['Status', 'Driver', 'Vehicle', 'Cold chain', 'Restaurant', 'Month'],
    num: { Hours: ['Transit hours'] },
    get: () =>
      rows('Delivery').map(x => {
        const { p, r, R } = ctx(x.po_id),
          t = x.dispatched_at || p.order_date;
        return {
          _d: t,
          _r: r,
          Status: x.delivery_status,
          Driver: lab('Driver', x.driver_id),
          Vehicle: lab('Delivery_Vehicle', x.vehicle_id),
          'Cold chain': x.temp_check_ok ? 'Passed' : 'Not passed',
          Restaurant: R,
          Month: MON(t),
          Hours:
            x.dispatched_at && x.delivered_at
              ? (new Date(x.delivered_at) - new Date(x.dispatched_at)) / 36e5
              : null,
        };
      }),
  },
  Returns: {
    n: 'Returns',
    u: 'Returns',
    d: 'Reason,Action,Status,Item,Restaurant,Month'.split(','),
    num: { Quantity: ['Quantity returned'], Refund: ['Refund amount', 1] },
    get: () =>
      rows('Return').map(x => {
        const { r, R } = ctx(x.po_id);
        return {
          _d: x.created_at,
          _r: r,
          Reason: x.return_reason || '–',
          Action: x.return_action || '–',
          Status: x.return_status,
          Item: lab('Item', x.item_id),
          Restaurant: R,
          Month: MON(x.created_at),
          Quantity: x.quantity_returned,
          Refund: x.refund_amount,
        };
      }),
  },
};
const TBL = {
  Orders: 'Purchase_Order',
  Lines: 'PurchaseOrderItems',
  Invoices: 'Invoice',
  Stock: 'Inventory_Batch',
  Deliveries: 'Delivery',
  Returns: 'Return',
};
for (const k in DS) {
  const D = DS[k],
    g = D.get,
    t = TBL[k];
  D.tbl = t;
  D.get = () => {
    const src = rows(t);
    return g().map((r, i) => ((r._k = key(t, src[i])), r));
  };
}
const MS = D => [
  ['count', 'Count of ' + D.u.toLowerCase()],
  ...Object.entries(D.num).flatMap(([k, [n]]) => [
    ['sum:' + k, 'Total ' + n.toLowerCase()],
    ['avg:' + k, 'Average ' + n.toLowerCase()],
  ]),
];
const mname = (D, m) => MS(D).find(x => x[0] == m)?.[1] || m;
const agg = (R, dim, f) => {
  const g = new Map();
  for (const r of R) {
    const k = r[dim] ?? '–';
    let a = g.get(k);
    if (!a) g.set(k, (a = { s: 0, n: 0, c: 0 }));
    a.c++;
    const v = f ? r[f] : null;
    if (v != null && v !== '' && !isNaN(v)) {
      a.s += +v;
      a.n++;
    }
  }
  return g;
};
const val = (a, A) => (!a ? 0 : A == 'count' ? a.c : A == 'sum' ? a.s : a.n ? a.s / a.n : 0);
const fm = (D, A, F, v) =>
  A != 'count' && D.num[F]?.[1] ? money(v) : (+v).toLocaleString(undefined, { maximumFractionDigits: 1 });
const short = v => {
  const a = Math.abs(v);
  return a >= 1e6
    ? +(v / 1e6).toFixed(1) + 'M'
    : a >= 1e3
      ? +(v / 1e3).toFixed(1) + 'k'
      : +(+v).toFixed(1) + '';
};
const nm = m => {
  if (m <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(m)),
    f = m / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
};
const TC = { ok: 'var(--ok-fg)', warn: 'var(--a)', bad: 'var(--bad-fg)', info: 'var(--info-fg)' };
const colr = (k, i) => TC[TONE[k]] || `var(--c${(i % PAL) + 1})`;
const uid = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const DEF = () => ({
  per: 'all',
  rest: '',
  w: [
    { t: 'kpi', title: 'Purchase orders', ds: 'Orders', m: 'count', w: 3, ic: 'clipboard' },
    {
      t: 'kpi',
      title: 'Open orders',
      ds: 'Orders',
      m: 'count',
      f: { d: 'Status', v: ['Pending', 'Confirmed', 'Dispatched'] },
      w: 3,
      ic: 'clock',
      tone: 'info',
    },
    {
      t: 'kpi',
      title: 'Unpaid invoices',
      ds: 'Invoices',
      m: 'sum:Amount',
      f: { d: 'Payment', v: ['Unpaid', 'Partial'] },
      w: 3,
      ic: 'wallet',
      tone: 'bad',
    },
    {
      t: 'kpi',
      title: 'Batches expiring within 30 days',
      ds: 'Stock',
      m: 'count',
      f: { d: 'Expiry', v: ['Expired', 'Within 30 days'] },
      w: 3,
      ic: 'alert',
      tone: 'warn',
    },
    {
      t: 'area',
      title: 'Order value by month',
      ds: 'Orders',
      m: 'sum:Amount',
      dim: 'Month',
      by: '',
      top: 12,
      w: 8,
    },
    {
      t: 'donut',
      title: 'Invoices by payment status',
      ds: 'Invoices',
      m: 'sum:Amount',
      dim: 'Payment',
      by: '',
      top: 6,
      sort: 'val',
      w: 4,
    },
    {
      t: 'hbar',
      title: 'Orders by status',
      ds: 'Orders',
      m: 'count',
      dim: 'Status',
      by: '',
      top: 8,
      sort: 'val',
      w: 6,
    },
    {
      t: 'hbar',
      title: 'Units in stock by warehouse',
      ds: 'Stock',
      m: 'sum:Quantity',
      dim: 'Warehouse',
      by: '',
      top: 8,
      sort: 'val',
      w: 6,
    },
    {
      t: 'bar',
      title: 'Top items by sales value',
      ds: 'Lines',
      m: 'sum:Revenue',
      dim: 'Item',
      by: '',
      top: 8,
      sort: 'val',
      w: 6,
    },
    {
      t: 'bar',
      title: 'Returns by reason',
      ds: 'Returns',
      m: 'count',
      dim: 'Reason',
      by: 'Status',
      top: 6,
      sort: 'val',
      w: 6,
    },
    { t: 'fefo', title: 'Stock to ship first', top: 10, w: 12 },
  ].map(w => ({ id: uid(), ...w })),
});
let CFG;
try {
  CFG = JSON.parse(localStorage.getItem(DK));
} catch (e) {}
if (!CFG || !Array.isArray(CFG.w)) CFG = DEF();
const saveCfg = () => {
  try {
    localStorage.setItem(DK, JSON.stringify(CFG));
  } catch (e) {}
};

function rowsOf(w, win, base) {
  const D = DS[w.ds];
  let R = (base || D.get()).filter(
    r =>
      (win
        ? !!r._d && String(r._d).slice(0, 10) >= win[0] && String(r._d).slice(0, 10) <= win[1]
        : inR(r._d)) &&
      (!CFG.rest || r._r == null || r._r == CFG.rest),
  );
  if (w.f?.d && w.f.v?.length) R = R.filter(r => w.f.v.includes(String(r[w.f.d])) != !!w.f.not);
  return R;
}
function calc(w) {
  const D = DS[w.ds],
    [A, F] = w.m.split(':'),
    fv = v => fm(D, A, F, v),
    R = rowsOf(w);
  if (w.t == 'kpi') return { v: val(agg(R, '__', F).get('–'), A), fv, money: A != 'count' && D.num[F]?.[1] };
  const dim = w.dim,
    g = agg(R, dim, F);
  let L = [...g.keys()],
    Sx;
  L = TIME.has(dim)
    ? L.sort().slice(-w.top)
    : L.sort(
        w.sort == 'lab' ? (x, y) => x.localeCompare(y) : (x, y) => val(g.get(y), A) - val(g.get(x), A),
      ).slice(0, w.top);
  if (w.by && w.by != dim && ['bar', 'line', 'area'].includes(w.t)) {
    const sg = agg(R, w.by, F),
      N = [...sg.keys()].sort((x, y) => val(sg.get(y), A) - val(sg.get(x), A)).slice(0, 6);
    Sx = N.map(n => {
      const m = agg(
        R.filter(r => (r[w.by] ?? '–') == n),
        dim,
        F,
      );
      return { name: n, v: L.map(l => val(m.get(l), A)) };
    });
  } else Sx = [{ name: mname(D, w.m), v: L.map(l => val(g.get(l), A)) }];
  return { L, Sx, fv, A };
}

function cart(w, c) {
  const { L, Sx, fv } = c,
    W = 600,
    H = 250,
    l = 46,
    r = 10,
    t = 10,
    b = 30,
    pw = W - l - r,
    ph = H - t - b,
    stack = w.t == 'bar' && Sx.length > 1,
    n = L.length,
    sw = pw / n,
    step = Math.ceil(n / 8);
  const mx = nm(
      Math.max(
        0,
        ...L.map((_, i) => (stack ? Sx.reduce((s, x) => s + x.v[i], 0) : Math.max(...Sx.map(x => x.v[i])))),
      ),
    ),
    y = v => t + ph - (v / mx) * ph;
  let o = `<svg viewBox="0 0 ${W} ${H}" class="ch" role="img" aria-label="${esc(w.title)}">`;
  for (let i = 0; i <= 4; i++) {
    const v = (mx * i) / 4;
    o += `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${short(v)}</text>`;
  }
  L.forEach((x, i) => {
    if (i % step == 0)
      o += `<text x="${l + sw * (i + 0.5)}" y="${H - 10}" text-anchor="middle" class="ax">${esc(x.length > 10 ? x.slice(0, 9) + '…' : x)}</text>`;
  });
  if (w.t == 'bar') {
    const k = stack ? 1 : Sx.length,
      bw = Math.min(44, (sw * 0.72) / k);
    L.forEach((x, i) => {
      let acc = 0;
      Sx.forEach((s, j) => {
        const v = s.v[i];
        o += `<rect x="${l + sw * (i + 0.5) - (bw * k) / 2 + (stack ? 0 : j * bw)}" y="${y(acc + v)}" width="${bw}" height="${Math.max((v / mx) * ph, 0)}" rx="2" fill="${colr(s.name, j)}"><title>${esc(x)} · ${esc(s.name)}: ${fv(v)}</title></rect>`;
        acc += v;
      });
    });
  } else
    Sx.forEach((s, j) => {
      const P2 = s.v.map((v, i) => [l + sw * (i + 0.5), y(v)]),
        k = colr(s.name, j),
        d = P2.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
      if (w.t == 'area' && P2.length)
        o += `<path d="${d}L${P2.at(-1)[0]} ${t + ph}L${P2[0][0]} ${t + ph}Z" fill="${k}" opacity=".16"/>`;
      o +=
        `<path d="${d}" fill="none" stroke="${k}" stroke-width="2.4" stroke-linejoin="round"/>` +
        P2.map(
          (p, i) =>
            `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${k}"><title>${esc(L[i])} · ${esc(s.name)}: ${fv(s.v[i])}</title></circle>`,
        ).join('');
    });
  return (
    o +
    '</svg>' +
    (Sx.length > 1
      ? `<div class="lg">${Sx.map((s, j) => `<span><i style="background:${colr(s.name, j)}"></i>${esc(s.name)}</span>`).join('')}</div>`
      : '')
  );
}

function fefo(w) {
  const days = d => Math.ceil((new Date(d) - new Date()) / 864e5),
    B = rows('Inventory_Batch')
      .filter(b => b.expiry_date)
      .sort((a, b) => (a.expiry_date < b.expiry_date ? -1 : 1))
      .slice(0, w.top || 10);
  return B.length
    ? `<table><thead><tr><th>Order</th><th>Batch</th><th>Item</th><th>Warehouse</th><th class="num">Qty</th><th>Expires</th><th>Status</th></tr></thead><tbody>${B.map(
        (b, n) => {
          const d = days(b.expiry_date);
          return `<tr><td><span class="rank">${n + 1}</span></td><td>${lk('Inventory_Batch', b.batch_id)}</td><td>${lk('Item', b.item_id)}</td><td>${lk('Warehouse', b.warehouse_id)}</td><td class="num">${b.quantity_available}</td><td>${b.expiry_date}</td><td><span class="tag ${d < 0 ? 'bad' : d <= 30 ? 'warn' : 'ok'}">${d < 0 ? 'Expired' : d + ' days left'}</span></td></tr>`;
        },
      ).join('')}</tbody></table>`
    : '<div class="empty">No batches recorded yet.</div>';
}

/* ---- Chart.js charts (falls back to the built-in SVG/CSS charts if Chart.js did not load) ---- */
const CH = new Map();
const cssv = s => {
  const m = /^var\((--[\w-]+)\)$/.exec(s);
  return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || s : s;
};
const alpha = (c, a) =>
  /^#[0-9a-f]{6}$/i.test(c)
    ? `rgba(${parseInt(c.slice(1, 3), 16)},${parseInt(c.slice(3, 5), 16)},${parseInt(c.slice(5, 7), 16)},${a})`
    : c;
const killCharts = () => {
  for (const ch of CH.values()) ch.destroy();
  CH.clear();
};
function chartBox(w, c) {
  const v = c.Sx[0].v,
    T = v.reduce((a, b) => a + b, 0) || 1,
    alt = esc(
      w.title +
        ': ' +
        c.L.slice(0, 8)
          .map((l, i) => l + ' ' + c.fv(v[i]))
          .join(', '),
    );
  if (w.t == 'donut')
    return `<div class="dn"><div class="cv dc"><canvas data-w="${w.id}" role="img" aria-label="${alt}"></canvas></div><div class="lg">${c.L.map((l, i) => `<span data-i="${i}"><i style="background:${colr(l, i)}"></i>${esc(l)} · <b>${c.fv(v[i])}</b> (${Math.round((v[i] / T) * 100)}%)</span>`).join('')}</div></div>`;
  return `<div class="cv" style="--h:${w.t == 'hbar' ? Math.max(150, c.L.length * 34 + 24) : 260}px"><canvas data-w="${w.id}" role="img" aria-label="${alt}"></canvas></div>`;
}

function chartCfg(w, c, k) {
  const D = DS[w.ds],
    [A, F] = w.m.split(':'),
    cur = A != 'count' && D.num[F]?.[1] ? ' EGP' : '',
    fv = x => c.fv(x) + cur,
    labels = c.L.map(x => L(String(x))),
    one = c.Sx.length == 1,
    v = c.Sx[0].v,
    T = v.reduce((a, b) => a + b, 0) || 1,
    stack = w.t == 'bar' && c.Sx.length > 1,
    hb = w.t == 'hbar',
    dn = w.t == 'donut',
    ar = LANG == 'ar',
    col = (s, j) => cssv(colr(s, j)),
    cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s),
    pct = x => (A != 'avg' && one ? ` (${((x / T) * 100).toFixed(x / T < 0.1 ? 1 : 0)}%)` : '');
  const tip = {
    enabled: true,
    backgroundColor: k.fg,
    titleColor: k.bg,
    bodyColor: k.bg,
    footerColor: k.bg,
    padding: 10,
    cornerRadius: 8,
    boxPadding: 5,
    usePointStyle: true,
    rtl: ar,
    textDirection: ar ? 'rtl' : 'ltr',
    callbacks: {
      title: it => it[0]?.label ?? '',
      label: x =>
        dn ? `${fv(x.raw)}${pct(x.raw)}` : `${x.dataset.label}: ${fv(x.raw)}${hb ? pct(x.raw) : ''}`,
      labelColor: x => ({
        borderColor: 'transparent',
        backgroundColor: Array.isArray(x.dataset.backgroundColor)
          ? x.dataset.backgroundColor[x.dataIndex]
          : x.dataset.borderColor || x.dataset.backgroundColor,
        borderRadius: 3,
      }),
      footer: it => [
        ...(stack && A != 'avg' && it.length > 1
          ? [`${L('Total')}: ${fv(it.reduce((s, x) => s + x.raw, 0))}`]
          : []),
        L('Click to view records'),
      ],
    },
  };
  const base = {
    responsive: true,
    maintainAspectRatio: false,
    onHover: (ev, els) => {
      if (ev.native && ev.native.target) ev.native.target.style.cursor = els.length ? 'pointer' : 'default';
    },
    onClick: (ev, els, ch) => {
      const hit = ch.getElementsAtEventForMode(ev, 'nearest', { intersect: true }, true),
        el =
          hit[0] ||
          ch.getElementsAtEventForMode(ev, 'index', { intersect: false, axis: hb ? 'y' : 'x' }, true)[0];
      if (!el) return;
      drillTo(
        w,
        c,
        el.index,
        hit[0] && w.by && w.by != w.dim && ['bar', 'line', 'area'].includes(w.t)
          ? c.Sx[el.datasetIndex]?.name
          : null,
      );
    },
    animation: k.calm ? false : { duration: 450 },
    layout: { padding: { top: 4 } },
    plugins: {
      tooltip: tip,
      legend: {
        display: !one && !dn,
        position: 'top',
        align: 'start',
        labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8, color: k.tx },
      },
    },
  };
  const tick = cb => ({ color: k.tx, callback: cb });
  if (dn) {
    const ctr = {
      id: 'ctr',
      afterDraw(ch) {
        if (A == 'avg') return;
        const a = ch.chartArea,
          x = ch.ctx,
          cx = (a.left + a.right) / 2,
          cy = (a.top + a.bottom) / 2;
        x.save();
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillStyle = k.fg;
        x.font = '800 22px ' + Chart.defaults.font.family;
        x.fillText(short(T), cx, cy - 7);
        x.fillStyle = k.tx;
        x.font = '500 11px ' + Chart.defaults.font.family;
        x.fillText(L('Total'), cx, cy + 14);
        x.restore();
      },
    };
    return {
      type: 'doughnut',
      plugins: [ctr],
      data: {
        labels,
        datasets: [
          {
            label: c.Sx[0].name,
            data: v,
            backgroundColor: c.L.map((l, i) => col(l, i)),
            borderColor: k.bg,
            borderWidth: 2,
            hoverOffset: 7,
          },
        ],
      },
      options: { ...base, cutout: '64%', plugins: { ...base.plugins, legend: { display: false } } },
    };
  }
  if (hb) {
    const vl = {
      id: 'vl',
      afterDatasetsDraw(ch) {
        const x = ch.ctx;
        x.save();
        x.font = '600 11.5px ' + Chart.defaults.font.family;
        x.fillStyle = k.fg;
        x.textBaseline = 'middle';
        x.textAlign = 'left';
        ch.getDatasetMeta(0).data.forEach((b, i) => x.fillText(c.fv(v[i]), b.x + 6, b.y));
        x.restore();
      },
    };
    const bg = c.L.map((l, i) => col(l, i));
    return {
      type: 'bar',
      plugins: [vl],
      data: {
        labels,
        datasets: [
          {
            label: c.Sx[0].name,
            data: v,
            backgroundColor: bg,
            hoverBackgroundColor: bg.map(x => alpha(x, 0.78)),
            borderRadius: 6,
            barPercentage: 0.7,
            categoryPercentage: 0.9,
          },
        ],
      },
      options: {
        ...base,
        indexAxis: 'y',
        interaction: { mode: 'index', axis: 'y', intersect: false },
        scales: {
          x: {
            beginAtZero: true,
            grace: '22%',
            grid: { color: k.gr },
            border: { display: false },
            ticks: tick(x => short(x)),
          },
          y: {
            grid: { display: false },
            border: { color: k.gr },
            ticks: tick(function (i) {
              return cut(this.getLabelForValue(i), 18);
            }),
          },
        },
      },
    };
  }
  const line = w.t != 'bar';
  const ds = c.Sx.map((s, j) => {
    const cl = col(s.name, j),
      o = { label: L(s.name), data: s.v };
    return line
      ? {
          ...o,
          borderColor: cl,
          backgroundColor: alpha(cl, w.t == 'area' ? 0.16 : 1),
          fill: w.t == 'area',
          tension: 0.3,
          borderWidth: 2.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: cl,
          pointBorderColor: k.bg,
          pointBorderWidth: 1.5,
        }
      : {
          ...o,
          backgroundColor: cl,
          hoverBackgroundColor: alpha(cl, 0.78),
          borderRadius: 4,
          maxBarThickness: 44,
        };
  });
  return {
    type: line ? 'line' : 'bar',
    data: { labels, datasets: ds },
    options: {
      ...base,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          stacked: stack,
          grid: { display: false },
          border: { color: k.gr },
          ticks: {
            ...tick(function (i) {
              return cut(this.getLabelForValue(i), 12);
            }),
            maxRotation: 0,
            autoSkipPadding: 8,
          },
        },
        y: {
          stacked: stack,
          beginAtZero: true,
          grace: '6%',
          grid: { color: k.gr },
          border: { display: false },
          ticks: { ...tick(x => short(x)), maxTicksLimit: 6 },
        },
      },
    },
  };
}

function mountCharts(still) {
  killCharts();
  const cs = [...document.querySelectorAll('canvas[data-w]')];
  if (!cs.length || !window.Chart) return;
  const cs0 = getComputedStyle(document.body),
    k = {
      tx: cssv('var(--m)'),
      gr: cssv('var(--b)'),
      fg: cssv('var(--t)'),
      bg: cssv('var(--c)'),
      calm: !!still || matchMedia('(prefers-reduced-motion:reduce)').matches,
    };
  Chart.defaults.font.family = cs0.fontFamily;
  Chart.defaults.font.size = 11.5;
  Chart.defaults.color = k.tx;
  for (const cv of cs) {
    const w = CFG.w.find(x => x.id == cv.dataset.w);
    if (!w) continue;
    try {
      const cc = calc(w),
        ch = new Chart(cv, chartCfg(w, cc, k));
      CH.set(w.id, ch);
      if (w.t == 'donut')
        cv.closest('.dn')
          .querySelectorAll('.lg span')
          .forEach(sp => {
            const i = +sp.dataset.i,
              on = () => {
                const a = [{ datasetIndex: 0, index: i }],
                  r = cv.getBoundingClientRect();
                ch.setActiveElements(a);
                ch.tooltip.setActiveElements(a, { x: r.width / 2, y: r.height / 2 });
                ch.update('none');
              },
              off = () => {
                ch.setActiveElements([]);
                ch.tooltip.setActiveElements([], { x: 0, y: 0 });
                ch.update('none');
              };
            sp.onmouseenter = sp.onfocus = on;
            sp.onmouseleave = sp.onblur = off;
            sp.tabIndex = 0;
            sp.setAttribute('role', 'link');
            sp.onclick = () => drillTo(w, cc, i);
            sp.onkeydown = e => {
              if (e.key == 'Enter') drillTo(w, cc, i);
            };
          });
    } catch (e) {
      cv.replaceWith(
        Object.assign(document.createElement('div'), {
          className: 'empty',
          textContent: 'Can’t draw this chart: ' + e.message,
        }),
      );
    }
  }
}
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', () => mountCharts(1));

function wbody(w) {
  if (w.t == 'fefo') return fefo(w);
  const c = calc(w);
  if (w.t == 'kpi') return `<b>${c.fv(c.v)}${c.money ? ' <span class="un">EGP</span>' : ''}</b>`;
  if (!c.L.length) return '<div class="empty">No data for these filters.</div>';
  if (window.Chart) return chartBox(w, c);
  const v = c.Sx[0].v;
  if (w.t == 'hbar') {
    const m = Math.max(...v, 1e-9);
    return c.L.map(
      (l, i) =>
        `<div class="row v"><span title="${esc(l)}">${esc(l)}</span><div class="trk"><i style="width:${(v[i] / m) * 100}%;background:${colr(l, i)}"></i></div><em>${c.fv(v[i])}</em></div>`,
    ).join('');
  }
  if (w.t == 'donut') {
    const T = v.reduce((a, b) => a + b, 0) || 1,
      R = 70,
      C = 2 * Math.PI * R;
    let a = 0;
    return `<div class="dn"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(w.title)}">${v
      .map((x, i) => {
        const n = (x / T) * C,
          s = `<circle cx="100" cy="100" r="${R}" fill="none" stroke="${colr(c.L[i], i)}" stroke-width="28" stroke-dasharray="${n.toFixed(2)} ${(C - n).toFixed(2)}" stroke-dashoffset="${(-a).toFixed(2)}" transform="rotate(-90 100 100)"><title>${esc(c.L[i])}: ${c.fv(x)}</title></circle>`;
        a += n;
        return s;
      })
      .join(
        '',
      )}${c.A == 'avg' ? '' : `<text x="100" y="102" text-anchor="middle" class="dv">${short(T)}</text><text x="100" y="120" text-anchor="middle" class="ax">Total</text>`}</svg><div class="lg">${c.L.map((l, i) => `<span><i style="background:${colr(l, i)}"></i>${esc(l)} · <b>${c.fv(v[i])}</b> (${Math.round((v[i] / T) * 100)}%)</span>`).join('')}</div></div>`;
  }
  return cart(w, c);
}
const subT = w => {
  if (w.t == 'fefo') return L('Earliest expiry first (FEFO), so the oldest stock leaves before it spoils.');
  if (w.t == 'kpi') return '';
  const D = DS[w.ds];
  return (
    L(mname(D, w.m)) +
    ' ' +
    L('by') +
    ' ' +
    L(w.dim.toLowerCase()) +
    (w.by && ['bar', 'line', 'area'].includes(w.t) ? ' ' + L('and') + ' ' + L(w.by.toLowerCase()) : '') +
    (w.f?.d && w.f.v?.length
      ? ` · ${L(w.f.not ? 'excluding' : 'only')} ${L(w.f.d.toLowerCase())}: ${w.f.v.map(x => L(x)).join(', ')}`
      : '')
  );
};
const autoT = n =>
  n.t == 'fefo'
    ? 'Stock to ship first'
    : n.t == 'kpi'
      ? mname(DS[n.ds], n.m)
      : `${mname(DS[n.ds], n.m)} by ${n.dim.toLowerCase()}`;

function wedit(w, isNew, cb) {
  const o = JSON.parse(JSON.stringify(w)),
    T = {
      kpi: 'Single number (KPI)',
      bar: 'Column chart',
      hbar: 'Ranked bars',
      line: 'Line chart',
      area: 'Area chart',
      donut: 'Donut chart',
      fefo: 'FEFO expiry table',
    };
  const opts = L => L.map(([a, b]) => `<option value="${esc(a)}">${esc(b)}</option>`).join(''),
    sel = (id, L) => `<select id="w_${id}">${opts(L)}</select>`,
    g = id => $('#w_' + id);
  $('#dlg').innerHTML =
    `<div><div class="dh"><h2 id="dt">${isNew ? 'Add' : 'Edit'} widget</h2><button type="button" class="ib" data-x aria-label="Close">${ic('x', 18)}</button></div><form id="wf" novalidate><div class="grid">
 <label style="grid-column:1/-1">Title<input id="w_title" value="${esc(o.title)}" placeholder="Leave blank to name it automatically"></label>
 <label>Display as${sel('t', Object.entries(T))}</label><label>Width${sel('w', [
   [3, '¼ (small)'],
   [4, '⅓'],
   [6, '½'],
   [8, '⅔'],
   [12, 'Full width'],
 ])}</label>
 <label>Data${sel(
   'ds',
   Object.entries(DS).map(([k, v]) => [k, v.n]),
 )}</label><label>Measure<select id="w_m"></select></label>
 <label>Group by<select id="w_dim"></select></label><label>Break down by (optional)<select id="w_by"></select></label>
 <label>Show top<input id="w_top" type="number" min="1" max="50"></label><label>Order${sel('sort', [
   ['val', 'Highest first'],
   ['lab', 'A → Z'],
 ])}</label>
 <label>Only where<select id="w_fd"></select></label><label>…is one of<select id="w_fv" multiple size="4"></select></label>
 <label class="ck"><input type="checkbox" id="w_not"><span>Exclude those values instead</span></label><label>Accent colour${sel(
   'tone',
   [
     ['', 'Teal'],
     ['info', 'Blue'],
     ['warn', 'Amber'],
     ['bad', 'Red'],
   ],
 )}</label>
 </div><div class="foot"><button type="button" class="btn ghost" data-x>Cancel</button><button class="btn">${isNew ? 'Add widget' : 'Save'}</button></div></form></div>`;
  const fill = (id, L, v, blank) => {
      g(id).innerHTML = (blank ? '<option value="">None</option>' : '') + opts(L);
      if (v != null && L.some(x => x[0] == v)) g(id).value = v;
    },
    fv = () => {
      const D = DS[g('ds').value],
        d = g('fd').value,
        V = d ? [...new Set(D.get().map(r => String(r[d] ?? '–')))].sort() : [];
      g('fv').innerHTML = V.map(
        x =>
          `<option value="${esc(x)}" ${o.f?.d == d && o.f.v?.includes(x) ? 'selected' : ''}>${esc(x)}</option>`,
      ).join('');
    },
    lock = () => {
      const t = g('t').value,
        k = t == 'kpi',
        f = t == 'fefo';
      for (const i of ['ds', 'm', 'dim', 'by', 'top', 'sort', 'fd', 'fv', 'not'])
        g(i).disabled = (f && i != 'top') || (k && ['dim', 'by', 'top', 'sort'].includes(i));
      if (!['bar', 'line', 'area'].includes(t)) g('by').disabled = true;
    },
    ds = () => {
      const D = DS[g('ds').value],
        X = D.d.map(x => [x, x]);
      fill('m', MS(D), o.m);
      fill('dim', X, o.dim);
      fill('by', X, o.by, 1);
      fill('fd', X, o.f?.d, 1);
      fv();
      lock();
    };
  g('t').value = o.t;
  g('w').value = o.w;
  g('ds').value = o.ds || 'Orders';
  g('top').value = o.top || 8;
  g('sort').value = o.sort || 'val';
  g('tone').value = o.tone || '';
  g('not').checked = !!o.f?.not;
  ds();
  g('ds').onchange = () => {
    o.m = o.dim = o.by = '';
    o.f = null;
    ds();
  };
  g('fd').onchange = fv;
  g('t').onchange = lock;
  $('#dlg').showModal();
  wire();
  $('#wf').onsubmit = ev => {
    ev.preventDefault();
    const n = {
        id: o.id,
        t: g('t').value,
        w: +g('w').value,
        ds: g('ds').value,
        m: g('m').value,
        dim: g('dim').value,
        by: g('by').value,
        top: Math.max(1, Math.min(50, +g('top').value || 8)),
        sort: g('sort').value,
        tone: g('tone').value,
        ic: o.ic,
      },
      fd = g('fd').value,
      fvs = [...g('fv').selectedOptions].map(x => x.value);
    if (fd && fvs.length) n.f = { d: fd, v: fvs, not: g('not').checked };
    n.title = g('title').value.trim() || autoT(n);
    close();
    cb(n);
  };
}

/* ---- Dashboard v2: KPI trends, chart drill-down, alert cards · table density & column menu ---- */
const ld = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ld(new Date());
const addD = (s, n) => {
  const d = new Date(s + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return ld(d);
};
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const addM = (k, n) => {
  const [y, m] = k.split('-').map(Number),
    d = new Date(y, m - 1 + n, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
};
for (const k of ['Orders', 'Lines', 'Invoices', 'Deliveries', 'Returns']) DS[k].flow = true; // stock is a snapshot, so it has no "change vs previous period"

/* KPI: change vs the previous period of the same length + sparkline */
function kpiWin() {
  const t = today();
  let cur, len;
  if (CFG.per == 'custom') {
    if (!CFG.from || !CFG.to) return null;
    cur = [CFG.from, CFG.to];
    len = dayDiff(CFG.from, CFG.to) + 1;
  } else if (CFG.per == 'all') {
    len = 30;
    cur = [addD(t, -29), t];
  } else {
    const r = rng();
    cur = [r[0], t];
    len = dayDiff(r[0], t) + 1;
  }
  return { cur, prev: [addD(cur[0], -len), addD(cur[0], -1)], len, all: CFG.per == 'all' };
}
function spark(w, base) {
  const D = DS[w.ds],
    [A, F] = w.m.split(':'),
    R = rowsOf(w, null, base).filter(r => r._d);
  if (R.length < 2) return '';
  const ds = R.map(r => String(r._d).slice(0, 10)).sort(),
    a = ds[0],
    b = ds[ds.length - 1],
    span = dayDiff(a, b),
    mode = span > 120 ? 'm' : span > 35 ? 'w' : 'd',
    cap = { m: 12, w: 13, d: 30 }[mode],
    key = s =>
      mode == 'm'
        ? s.slice(0, 7)
        : mode == 'w'
          ? addD(s, -((new Date(s + 'T12:00:00').getDay() + 6) % 7))
          : s,
    step = k => (mode == 'm' ? addM(k, -1) : addD(k, mode == 'w' ? -7 : -1)),
    first = key(a),
    ks = [];
  for (let k = key(b); ks.length < cap; k = step(k)) {
    ks.unshift(k);
    if (k <= first) break;
  }
  if (ks.length < 2) return '';
  const g = agg(
      R.map(r => ({ ...r, __k: key(String(r._d).slice(0, 10)) })),
      '__k',
      F,
    ),
    v = ks.map(k => val(g.get(k), A)),
    mx = Math.max(...v, 0),
    X = i => ((i / (v.length - 1)) * 100).toFixed(1),
    Y = x => (mx > 0 ? 27 - (x / mx) * 23 : 27).toFixed(1),
    d = v.map((x, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(x)).join(''),
    n = Math.min(12, ks.length),
    tt = ks
      .slice(-n)
      .map((k, i) => `${k}: ${fm(D, A, F, v[v.length - n + i])}`)
      .join('\n');
  return `<svg class="sp ${w.tone || ''}" viewBox="0 0 100 30" preserveAspectRatio="none" role="img" aria-label="${esc(L('Trend over time'))}"><title>${esc(tt)}</title><path class="sa" d="${d}L100 30L0 30Z"/><path class="sl" d="${d}"/></svg>`;
}
function kpiExtra(w) {
  const D = DS[w.ds];
  if (!D.flow) return { sp: '', dl: '' };
  const base = D.get(),
    W = kpiWin(),
    [A, F] = w.m.split(':'),
    mon = A != 'count' && D.num[F]?.[1],
    f = x => fm(D, A, F, x) + (mon ? ' EGP' : ''),
    v = win => val(agg(rowsOf(w, win, base), '__', F).get('–'), A);
  let dl = '';
  if (W) {
    const c = v(W.cur),
      p = v(W.prev),
      inv = w.tone == 'bad' || w.tone == 'warn',
      dir = c > p ? 'up' : c < p ? 'down' : 'flat',
      good = dir == 'flat' ? '' : (dir == 'up') != inv ? 'good' : 'bad',
      pc = p ? Math.abs(((c - p) / p) * 100) : 0,
      txt =
        !p && !c
          ? '–'
          : !p
            ? 'New'
            : pc < 0.05
              ? '0%'
              : pc >= 1000
                ? '>999%'
                : (pc < 10 ? pc.toFixed(1) : Math.round(pc)) + '%',
      lab = W.all ? 'Last 30 days vs previous 30' : `vs previous ${W.len} days`,
      tip = `${L(W.all ? 'Last 30 days' : 'Selected period')}: ${f(c)} · ${L(W.all ? 'Previous 30 days' : 'Previous period')}: ${f(p)}`;
    dl = `<div class="kd ${dir} ${good}" title="${esc(tip)}"><span class="ka">${txt == '–' ? '' : `<span class="sr">${dir == 'up' ? 'Up' : dir == 'down' ? 'Down' : 'No change'} </span><span aria-hidden="true">${{ up: '▲', down: '▼', flat: '●' }[dir]}</span> `}${txt}</span><span>${lab}</span></div>`;
  }
  return { sp: spark(w, base), dl };
}

/* Alerts: things that need action now (live status, not limited by the period filter) */
const inRest = po => !CFG.rest || ctx(po).r == CFG.rest;
const units = R => Number(sum(R, 'quantity_available')).toLocaleString() + ' units';
const stockMap = () => {
  const m = new Map(),
    t = today();
  for (const b of rows('Inventory_Batch')) {
    if (b.expiry_date && b.expiry_date < t) continue;
    m.set(b.item_id, (m.get(b.item_id) || 0) + Number(b.quantity_available || 0));
  }
  return m;
};
const ALERTS = [
  {
    id: 'expired',
    tbl: 'Inventory_Batch',
    tone: 'bad',
    ic: 'alert',
    title: 'Expired batches with stock',
    rows: () =>
      rows('Inventory_Batch').filter(
        b => b.expiry_date && b.expiry_date < today() && +b.quantity_available > 0,
      ),
    sub: units,
  },
  {
    id: 'expiring',
    tbl: 'Inventory_Batch',
    tone: 'warn',
    ic: 'clock',
    title: 'Expiring within 7 days',
    rows: () =>
      rows('Inventory_Batch').filter(
        b =>
          b.expiry_date &&
          b.expiry_date >= today() &&
          b.expiry_date <= addD(today(), 7) &&
          +b.quantity_available > 0,
      ),
    sub: units,
  },
  {
    id: 'overdue',
    tbl: 'Invoice',
    tone: 'bad',
    ic: 'wallet',
    title: 'Overdue invoices',
    rows: () =>
      rows('Invoice').filter(
        i => i.payment_status != 'Paid' && i.due_date && i.due_date < today() && inRest(i.po_id),
      ),
    sub: R => money(sum(R, 'net_amount')) + ' EGP',
  },
  {
    id: 'cold',
    tbl: 'Delivery',
    tone: 'bad',
    ic: 'truck',
    title: 'Failed temperature checks',
    rows: () =>
      rows('Delivery').filter(
        d => (d.delivery_status == 'Delivered' || d.delivered_at) && !d.temp_check_ok && inRest(d.po_id),
      ),
    sub: () => 'Delivered without a passed check',
  },
  {
    id: 'late',
    tbl: 'Purchase_Order',
    tone: 'warn',
    ic: 'clipboard',
    title: 'Late orders',
    rows: () =>
      rows('Purchase_Order').filter(
        o =>
          o.requested_delivery_date &&
          o.requested_delivery_date < today() &&
          !['Delivered', 'Cancelled'].includes(o.order_status) &&
          inRest(o.po_id),
      ),
    sub: R => 'Oldest due ' + R.map(o => o.requested_delivery_date).sort()[0],
  },
  {
    id: 'lowstock',
    tbl: 'Item',
    tone: 'warn',
    ic: 'box',
    title: 'Items below reorder level',
    rows: () => {
      const m = stockMap();
      return rows('Item').filter(i => +i.reorder_level > 0 && (m.get(i.item_id) || 0) < +i.reorder_level);
    },
    sub: R => {
      const m = stockMap(),
        z = R.filter(i => !(m.get(i.item_id) > 0)).length;
      return z ? `${z} out of stock` : 'Restock soon';
    },
  },
];
const alertsHTML = () => {
  const A = ALERTS.map(a => ({ a, R: a.rows() })).filter(x => x.R.length);
  return (
    `<div class="alh"><h2>Needs attention</h2><small>Live status · not affected by the period filter</small></div>` +
    (A.length
      ? `<div class="als" style="--cd:${A.length == 6 ? 3 : A.length};--ct:${A.length == 4 ? 2 : Math.min(A.length, 3)}">${A.map(({ a, R }) => `<a class="al ${a.tone}" href="#/${a.tbl}?a=${a.id}"><span class="alt"><span class="ico ${a.tone}">${ic(a.ic, 18)}</span><b>${R.length}</b>${ic('right', 16)}</span><span class="alb"><span>${a.title}</span>${a.sub ? `<small>${a.sub(R)}</small>` : ''}</span></a>`).join('')}</div>`
      : `<div class="alok">${ic('check', 18)}Nothing needs attention right now.</div>`)
  );
};

/* Chart drill-down: open the matching records in the table */
function drillTo(w, c, i, sv) {
  const D = DS[w.ds];
  if (!D?.tbl || i == null || c.L[i] == null) return;
  location.hash =
    `#/${D.tbl}?w=${encodeURIComponent(w.id)}&dv=${encodeURIComponent(c.L[i])}` +
    (sv != null ? `&sv=${encodeURIComponent(sv)}` : '');
}

/* Tables: row density + column show/hide (both remembered in the browser) */
const DNK = 'nk-dens',
  CLK = 'nk-cols';
const getDens = () => {
  try {
    return localStorage.getItem(DNK) == 'compact' ? 'compact' : 'comfortable';
  } catch (e) {
    return 'comfortable';
  }
};
const setDens = d => {
  document.documentElement.dataset.dens = d;
  try {
    localStorage.setItem(DNK, d);
  } catch (e) {}
};
const colPrefs = () => {
  try {
    return JSON.parse(localStorage.getItem(CLK) || '{}') || {};
  } catch (e) {
    return {};
  }
};
const hidCols = t => new Set((colPrefs()[t] || []).filter(k => S[t].ks.includes(k)));
const saveHid = (t, s) => {
  const p = colPrefs();
  s.size ? (p[t] = [...s]) : delete p[t];
  try {
    localStorage.setItem(CLK, JSON.stringify(p));
  } catch (e) {}
};
const colBadge = (t, hid) =>
  hid.size ? `<em class="cn">${S[t].ks.length - hid.size}/${S[t].ks.length}</em>` : '';
const colsMenu = (t, hid) => {
  const e = S[t],
    one = e.ks.length - hid.size <= 1;
  return (
    `<div class="mh">Show columns</div>` +
    e.ks
      .map(
        k =>
          `<label class="mi"><input type="checkbox" data-c="${k}" ${hid.has(k) ? '' : 'checked'} ${one && !hid.has(k) ? 'disabled' : ''}><span>${esc(nice(k, t))}</span></label>`,
      )
      .join('') +
    `<div class="mf"><button type="button" class="btn ghost" data-all style="width:100%;justify-content:center">Show all columns</button></div>`
  );
};
const toolsHTML = (t, hid) => {
  const d = getDens();
  return `<span class="dd"><button type="button" class="btn ghost" id="colb" aria-haspopup="true" aria-expanded="false" aria-controls="colm">${ic('columns', 16)}<span>Columns</span>${colBadge(t, hid)}</button><div class="menu" id="colm" hidden>${colsMenu(t, hid)}</div></span><span class="seg" role="group" aria-label="Row density"><button type="button" data-d="comfortable" aria-pressed="${d == 'comfortable'}" title="Comfortable rows" aria-label="Comfortable rows">${ic('comfy', 17)}</button><button type="button" data-d="compact" aria-pressed="${d == 'compact'}" title="Compact rows" aria-label="Compact rows">${ic('compact', 17)}</button></span>`;
};
function wireTools(t, hid, redraw) {
  const cm = $('#colm'),
    cb = $('#colb'),
    open = o => {
      cm.hidden = !o;
      cb.setAttribute('aria-expanded', o);
    },
    sync = () => {
      const left = S[t].ks.length - hid.size;
      cm.querySelectorAll('[data-c]').forEach(i => {
        i.checked = !hid.has(i.dataset.c);
        i.disabled = i.checked && left <= 1;
      });
      const o = cb.querySelector('.cn');
      o && o.remove();
      cb.insertAdjacentHTML('beforeend', colBadge(t, hid));
    };
  cb.onclick = () => open(cm.hidden);
  cm.onchange = ev => {
    const c = ev.target.closest('[data-c]');
    if (!c) return;
    c.checked ? hid.delete(c.dataset.c) : hid.add(c.dataset.c);
    saveHid(t, hid);
    sync();
    redraw();
  };
  cm.onclick = ev => {
    if (ev.target.closest('[data-all]')) {
      hid.clear();
      saveHid(t, hid);
      sync();
      redraw();
    }
  };
  document.querySelector('.seg').onclick = ev => {
    const b = ev.target.closest('[data-d]');
    if (!b) return;
    setDens(b.dataset.d);
    document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x == b));
    fitTbl();
  };
}
addEventListener('click', e => {
  const m = $('#colm');
  if (m && !m.hidden && !e.target.closest('.dd')) {
    m.hidden = true;
    $('#colb')?.setAttribute('aria-expanded', 'false');
  }
});
addEventListener('keydown', e => {
  const m = $('#colm');
  if (e.key == 'Escape' && m && !m.hidden) {
    m.hidden = true;
    const b = $('#colb');
    b.setAttribute('aria-expanded', 'false');
    b.focus();
  }
});

/* key numbers count up each time the dashboard is (re)drawn */
function countUp(root) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  root.querySelectorAll('.kpi b').forEach(b => {
    const n = b.firstChild;
    if (!n || n.nodeType != 3) return;
    const s = n.nodeValue,
      m = /^(\d[\d,]*)(\.\d+)?(\s*)$/.exec(s);
    if (!m) return;
    const to = parseFloat((m[1] + (m[2] || '')).replace(/,/g, '')),
      dp = m[2] ? m[2].length - 1 : 0,
      t0 = performance.now(),
      D = 650;
    if (!to) return;
    const step = t => {
      if (!n.isConnected) return;
      const k = Math.min(1, (t - t0) / D),
        e = 1 - Math.pow(1 - k, 3);
      n.nodeValue =
        k < 1
          ? (to * e).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + m[3]
          : s;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function dash() {
  let ed = false,
    drag = null;
  const rs = rows('Restaurants'),
    opt = (L, v) =>
      L.map(([a, b]) => `<option value="${esc(a)}" ${a == v ? 'selected' : ''}>${esc(b)}</option>`).join('');
  $('#view').innerHTML =
    `<div class="dsh"><div class="bar dbar">${rangeHTML()}<label class="inl">Restaurant<select id="rst">${opt([['', 'All restaurants'], ...rs.map(r => [r.restaurant_id, r.restaurant_name])], CFG.rest)}</select></label><span class="meta" id="em"></span><span class="tools" id="tl"></span></div><div class="wgrid" id="grid"></div></div>`;
  const tools = () => {
    $('#tl').innerHTML = ed
      ? `<button class="btn ghost" id="rst0">${ic('reset', 16)}Reset</button><button class="btn ghost" id="aw">${ic('plus', 16)}Add widget</button><button class="btn" id="cz">${ic('check', 16)}Done</button>`
      : `<button class="btn ghost" id="cz">${ic('sliders', 16)}Customize</button>`;
    $('#em').textContent = ed ? 'Drag cards or use the arrows to reorder.' : '';
    $('#cz').onclick = () => {
      ed = !ed;
      tools();
      draw();
    };
    if (ed) {
      $('#aw').onclick = () =>
        wedit(
          {
            id: uid(),
            t: 'bar',
            w: 6,
            ds: 'Orders',
            m: 'count',
            dim: 'Status',
            by: '',
            top: 8,
            sort: 'val',
            title: '',
          },
          1,
          n => {
            CFG.w.push(n);
            saveCfg();
            draw();
            toast('Widget added');
          },
        );
      $('#rst0').onclick = async () => {
        if (
          !(await ask(
            'Restore the default dashboard? Your custom widgets will be removed.',
            'Reset',
            1,
            'Reset dashboard?',
          ))
        )
          return;
        CFG = DEF();
        saveCfg();
        dash();
        toast('Dashboard reset');
      };
    }
  };
  const draw = () => {
    killCharts();
    const cards = CFG.w.map(w => {
      let b,
        s = '',
        x = {};
      try {
        b = wbody(w);
        s = subT(w);
      } catch (er) {
        b = `<div class="empty">Can’t draw this widget: ${esc(er.message)}</div>`;
      }
      if (w.t == 'kpi')
        try {
          x = kpiExtra(w);
        } catch (er) {
          x = {};
        }
      const k = w.t == 'kpi',
        tb = ed
          ? `<div class="wt">${abtn('l', 'Move earlier', 'left')}${abtn('r', 'Move later', 'right')}${abtn('e', 'Edit widget', 'sliders')}${abtn('c', 'Duplicate', 'copy')}${abtn('d', 'Remove', 'trash', 'd')}</div>`
          : '';
      return `<article class="${k ? 'kpi' : 'card'} wg${ed ? ' ed' : ''}" style="--w:${w.w}" data-id="${w.id}"${ed ? ' draggable="true"' : ''}>${tb}${k ? `<div class="kt"><div class="ico ${w.tone || ''}">${ic(w.ic || IDS[w.ds], 18)}</div><small class="kn">${ed ? esc(w.title) : `<a class="kl" href="#/${DS[w.ds].tbl}?w=${w.id}">${esc(w.title)}${ic('right', 14)}</a>`}</small></div>${b}<div class="kf">${x.dl || ''}${x.sp || ''}</div>` : `<h3>${esc(w.title)}<small>${esc(s)}</small></h3>${b}`}</article>`;
    });
    /* layout: key numbers first, then what needs attention, then the charts and tables */
    let n = 0;
    while (n < CFG.w.length && CFG.w[n].t == 'kpi') n++;
    const al = `<section id="al" class="alerts" aria-label="Needs attention"></section>`;
    $('#grid').innerHTML = cards.length
      ? cards.slice(0, n).join('') +
        al +
        (n < cards.length ? `<h2 class="dsec">Trends &amp; breakdowns</h2>` : '') +
        cards.slice(n).join('')
      : al + `<div class="card empty">${ic('inbox', 34)}<p>Your dashboard is empty.</p></div>`;
    lbl($('#grid'));
    mountCharts();
    alr();
    if (!ed) countUp($('#grid'));
  };
  rangeWire(draw);
  const alr = () => {
    $('#al').innerHTML = alertsHTML();
    lbl($('#al'));
  };
  $('#rst').onchange = e => {
    CFG.rest = e.target.value;
    saveCfg();
    draw();
  };
  const gr = $('#grid'),
    idx = id => CFG.w.findIndex(w => w.id == id),
    mv = (i, j) => {
      if (j < 0 || j >= CFG.w.length || i == j) return;
      CFG.w.splice(j, 0, CFG.w.splice(i, 1)[0]);
      saveCfg();
      draw();
    };
  gr.onclick = async ev => {
    const b = ev.target.closest('[data-a]');
    if (!b) return;
    const id = b.closest('.wg').dataset.id,
      i = idx(id),
      w = CFG.w[i],
      a = b.dataset.a;
    if (a == 'l') mv(i, i - 1);
    else if (a == 'r') mv(i, i + 1);
    else if (a == 'e')
      wedit(w, 0, n => {
        CFG.w[idx(id)] = n;
        saveCfg();
        draw();
        toast('Widget saved');
      });
    else if (a == 'c') {
      CFG.w.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(w)), id: uid(), title: w.title + ' (copy)' });
      saveCfg();
      draw();
    } else if (
      a == 'd' &&
      (await ask(`Remove “${esc(w.title)}” from the dashboard?`, 'Remove', 1, 'Remove widget?'))
    ) {
      CFG.w.splice(idx(id), 1);
      saveCfg();
      draw();
    }
  };
  gr.ondragstart = e => {
    drag = e.target.closest('.wg')?.dataset.id;
  };
  gr.ondragover = e => {
    if (drag && e.target.closest('.wg')) e.preventDefault();
  };
  gr.ondrop = e => {
    const t = e.target.closest('.wg');
    if (drag && t) {
      e.preventDefault();
      mv(idx(drag), idx(t.dataset.id));
    }
    drag = null;
  };
  tools();
  draw();
}

/* ---- project documentation ---- */
const TY = { t: 'text', n: 'number', d: 'date', dt: 'date & time', b: 'yes / no', e: 'email', en: 'list' };
function docs() {
  const T = Object.keys(S),
    fks = T.reduce((n, t) => n + Object.values(S[t].cols).filter(c => c.type == 'fk').length, 0),
    junc = T.filter(t => S[t].pk.length > 1).length;
  $('#view').innerHTML =
    `<div class="card"><h3>About the project</h3><p class="lead">NileKitchen Supply coordinates ingredient procurement, cold-chain warehouse storage, branch ordering, fleet dispatch, invoicing and returns for partner restaurants. Stock is issued first-expired-first-out (FEFO) using each batch’s expiry date.</p>
 <div class="stats"><div><b>${T.length - junc}</b><span>Entities</span></div><div><b>${T.length}</b><span>Tables (3NF)</span></div><div><b>${fks}</b><span>Foreign keys</span></div><div><b>${junc}</b><span>Junction tables</span></div><div><b>SQL Server</b><span>Database</span></div></div></div>
 <div class="card"><h3>Conceptual ERD<small>Select the diagram to open it full size.</small></h3><a href="assets/ERD.png" target="_blank" rel="noopener"><img class="erd" src="assets/ERD.png" alt="Conceptual ERD of NileKitchen Supply"></a></div>
 <h3 class="sec">Data dictionary</h3><div class="dict">${T.map(
   t =>
     `<div class="card"><h4>${esc(t)}<small>${S[t].pk.length > 1 ? 'junction table' : S[t].g}</small></h4><ul>${S[
       t
     ].ks
       .map(f => {
         const c = S[t].cols[f],
           pk = S[t].pk.includes(f);
         return `<li>${nice(f)} ${pk ? '<span class="tag pk">PK</span>' : ''}${c?.type == 'fk' ? `<span class="tag fk">FK → ${c.arg}</span>` : ''}<span class="ty">${c ? (c.type == 'fk' ? '' : TY[c.type]) : 'number'}</span></li>`;
       })
       .join('')}</ul></div>`,
 ).join('')}</div>`;
}

/* ---- export ---- */
function exportSQL() {
  const v = x =>
    x == null ? 'NULL' : typeof x == 'number' ? x : `N'${isoDT(String(x)).replace(/'/g, "''")}'`;
  let s = '-- NileKitchen sample data\n';
  for (const t in S) {
    const e = S[t];
    if (!rows(t).length) continue;
    if (e.auto) s += `SET IDENTITY_INSERT [${t}] ON;\n`;
    rows(t).forEach(
      r => (s += `INSERT INTO [${t}] (${e.ks.join(', ')}) VALUES (${e.ks.map(k => v(r[k])).join(', ')});\n`),
    );
    if (e.auto) s += `SET IDENTITY_INSERT [${t}] OFF;\n`;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([s]));
  a.download = 'nilekitchen_data.sql';
  a.click();
  toast('SQL file downloaded');
}

/* ---- theme ---- */
const dark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t == 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const themeBtn = () => {
  $('#th').innerHTML = ic(dark() ? 'sun' : 'moon', 16) + (dark() ? 'Light mode' : 'Dark mode');
};

/* ---- shell & routing ---- */
const SUB = { dash: 'Orders, stock and payments at a glance', docs: 'How the database is designed' };
/* ---- sidebar: collapsible groups + live record-count badges ---- */
const NAVK = 'nk-nav',
  navState = () => {
    try {
      return JSON.parse(localStorage.getItem(NAVK) || '{}');
    } catch (e) {
      return {};
    }
  };
function setGrp(s, shut, save) {
  s.classList.toggle('shut', shut);
  s.querySelector('.gh').setAttribute('aria-expanded', !shut);
  s.querySelector('.gl').inert = shut;
  if (save) {
    const st = navState();
    shut ? (st[s.dataset.g] = 1) : delete st[s.dataset.g];
    try {
      localStorage.setItem(NAVK, JSON.stringify(st));
    } catch (e) {}
  }
}
const setN = (n, v) => {
  const t = v == null ? '' : String(v),
    old = n.textContent;
  if (old !== t) {
    n.textContent = t;
    if (old !== '') {
      n.classList.remove('bump');
      void n.offsetWidth;
      n.classList.add('bump');
    }
  }
  n.classList.toggle('z', v === 0);
};
function counts() {
  document.querySelectorAll('#nav a[data-t] .n').forEach(n => setN(n, rows(n.parentNode.dataset.t)?.length));
  document.querySelectorAll('#nav .grp').forEach(s => {
    const gn = s.querySelector('.gn');
    if (gn)
      setN(
        gn,
        [...s.querySelectorAll('a[data-t] .n')].reduce((a, n) => a + (+n.textContent || 0), 0),
      );
  });
}
function nav() {
  let g;
  const link = (id, i, n, c) =>
      `<a href="#/${id}" data-t="${id}">${ic(i, 17)}<span>${n}</span>${c ? '<small class="n"></small>' : ''}</a>`,
    G = [];
  for (const t in S) {
    if (S[t].g != g) {
      g = S[t].g;
      G.push({ n: g, items: [], tbl: 1 });
    }
    G[G.length - 1].items.push(link(t, IC[t], S[t].name, 1));
  }
  if (SHOW_DOCS) G.push({ n: 'Project', items: [link('docs', 'book', 'ERD &amp; data dictionary')] });
  G.push({ n: 'Data', items: [`<button class="nb" id="ex">${ic('download', 16)}Export as SQL</button>`] });
  const st = navState(),
    grp = (x, i) => {
      const shut = st[x.n] === 1;
      return `<section class="grp${shut ? ' shut' : ''}" data-g="${esc(x.n)}"><h4><button type="button" class="gh" id="gh${i}" aria-expanded="${!shut}" aria-controls="gl${i}">${ic('chev', 14)}<span>${x.n}</span>${x.tbl ? '<small class="gn"></small>' : ''}</button></h4><div class="gl" id="gl${i}" role="group" aria-labelledby="gh${i}"${shut ? ' inert' : ''}><div>${x.items.join('')}</div></div></section>`;
    };
  $('#nav').innerHTML =
    `<div class="brand"><img class="mark" src="img/logo-mark.png" alt="" width="40" height="40"><div><div class="logo">NileKitchen <span>Supply</span></div><div class="tagline">Fresh supply, zero kitchen downtime</div></div></div>` +
    `<button class="nb gs" id="gs" type="button">${ic('search', 16)}<span>Search</span><kbd>Ctrl K</kbd></button>` +
    link('dash', 'dashboard', 'Dashboard') +
    G.map(grp).join('') +
    `<div class="sp"></div><button class="nb" id="lg" type="button" lang="${LANG == 'ar' ? 'en' : 'ar'}">${ic('globe', 16)}${LANG == 'ar' ? 'English' : 'العربية'}</button><button class="nb" id="th"></button>`;
  $('#ex').onclick = exportSQL;
  themeBtn();
  $('#gs').onclick = cmdk;
  $('#lg').onclick = setLang;
  $('#nav').onclick = e => {
    const b = e.target.closest('.gh');
    if (b) {
      const s = b.closest('.grp');
      setGrp(s, !s.classList.contains('shut'), 1);
    }
  };
  $('#th').onclick = () => {
    const n = dark() ? 'light' : 'dark',
      sw = () => {
        document.documentElement.dataset.theme = n;
        try {
          localStorage.setItem('nk-theme', n);
        } catch (e) {}
        themeBtn();
        mountCharts(1);
      };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      document.startViewTransition(sw);
    else {
      document.querySelectorAll('canvas,svg.ch,.chart').forEach(c => c.classList.add('thfade'));
      sw();
      requestAnimationFrame(() =>
        document.querySelectorAll('.thfade').forEach(c => c.classList.remove('thfade')),
      );
    }
  };
}
const menu = o => {
  $('#nav').classList.toggle('open', o);
  $('#scrim').classList.toggle('show', o);
  $('#mb').setAttribute('aria-expanded', o);
  if (o) $('#nav a')?.focus();
};
function go() {
  if (!Object.keys(db).length) return;
  const [h, qs] = (location.hash.slice(2) || 'dash').split('?'),
    [t, idr] = h.split('/'),
    id = idr ? decodeURIComponent(idr) : null,
    P = new URLSearchParams(qs || ''),
    ok = Object.hasOwn(S, t),
    v = $('#view');
  menu(false);
  if (ok && id != null && !find(t, id)) {
    location.replace('#/' + t);
    return;
  }
  const rec = ok && id != null ? find(t, id) : null,
    title =
      t == 'dash'
        ? 'Dashboard'
        : t == 'docs'
          ? 'ERD & data dictionary'
          : rec
            ? lab(t, id)
            : ok
              ? S[t].name
              : 'Not found';
  document.querySelectorAll('#nav a').forEach(a => {
    const on = a.dataset.t == t;
    a.classList.toggle('on', on);
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  counts();
  document
    .querySelectorAll('#nav .grp')
    .forEach(s => s.classList.toggle('has-on', !!s.querySelector('a.on')));
  $('#title').textContent = title;
  $('#sub').textContent = rec ? S[t].name + ' · ' + S[t].g : SUB[t] || (ok ? S[t].g : '');
  document.title = L(title) + ' · NileKitchen Supply';
  bcrumb(
    t == 'dash'
      ? []
      : t == 'docs'
        ? [['Dashboard', '#/'], ['Project'], ['ERD & data dictionary']]
        : ok
          ? [['Dashboard', '#/'], [S[t].g], [S[t].name, rec ? '#/' + t : null], ...(rec ? [[title]] : [])]
          : [['Dashboard', '#/'], ['Not found']],
  );
  t == 'dash'
    ? dash()
    : t == 'docs'
      ? docs()
      : ok
        ? rec
          ? detail(t, id)
          : entity(t, P)
        : (v.innerHTML = '<div class="empty">Page not found.</div>');
  lbl(v);
  const rk = t + '/' + (id || '');
  if (go.t !== rk) {
    const ag = $('#nav a.on')?.closest('.grp');
    if (ag?.classList.contains('shut')) setGrp(ag, false, 1);
    v.classList.remove('in');
    void v.offsetWidth;
    v.classList.add('in');
    scrollTo(0, 0);
    if (go.t !== undefined) $('#title').focus({ preventScroll: true });
  }
  go.t = rk;
}
/* burger button: slides the drawer on phones, collapses/expands the sidebar on desktop (remembered) */
const root = document.documentElement,
  isMob = () => matchMedia('(max-width:820px)').matches,
  mbl = s => (LANG == 'ar' ? DICT[s.toLowerCase()] || s : s);
const syncMb = () => {
  const b = $('#mb'),
    o = isMob() ? $('#nav').classList.contains('open') : !root.classList.contains('nav-off');
  b.setAttribute('aria-expanded', o);
  b.setAttribute('aria-label', mbl(o ? 'Hide menu' : 'Show menu'));
  b.title = b.getAttribute('aria-label');
};
$('#mb').innerHTML =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';
$('#mb').onclick = () => {
  if (isMob()) {
    menu(!$('#nav').classList.contains('open'));
    return syncMb();
  }
  const off = root.classList.toggle('nav-off');
  try {
    localStorage.setItem('nk-nav', off ? 'off' : 'on');
  } catch (e) {}
  if (off && $('#nav').contains(document.activeElement)) $('#mb').focus();
  syncMb();
};
$('#nav').addEventListener('transitionend', e => {
  if (e.target.id == 'nav' && e.propertyName.includes('margin'))
    CH.forEach(c => {
      try {
        c.resize();
      } catch (x) {}
    });
});
matchMedia('(max-width:820px)').addEventListener('change', syncMb);
syncMb();
$('#scrim').onclick = () => menu(false);
for (const id of ['#dlg', '#cfm'])
  $(id).addEventListener('click', e => {
    if (e.target === e.currentTarget) e.currentTarget.id == 'dlg' ? close() : e.currentTarget.close();
  });
addEventListener('keydown', e => {
  if (
    e.key == '/' &&
    !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) &&
    !document.querySelector('dialog[open]') &&
    $('#q')
  ) {
    e.preventDefault();
    $('#q').focus();
  }
});
/* ---- v7 UX extras: remembered sort, CSV export, search highlight, row click, unsaved-changes guard, shortcuts, back to top ---- */
Object.assign(
  DICT,
  Object.fromEntries(
    `export csv (current view)|تصدير CSV (العرض الحالي)
csv file downloaded|تم تنزيل ملف CSV
nothing to export.|لا يوجد ما يمكن تصديره.
discard changes?|تجاهل التغييرات؟
you have unsaved changes. discard them?|لديك تغييرات غير محفوظة. هل تريد تجاهلها؟
discard|تجاهل
keyboard shortcuts|اختصارات لوحة المفاتيح
back to top|العودة للأعلى
open global search|فتح البحث الشامل
search this table|البحث في هذا الجدول
add a new record|إضافة سجل جديد
go to dashboard|الذهاب إلى لوحة المؤشرات
show this help|عرض هذه المساعدة
close dialog|إغلاق النافذة
click any row to open its details.|اضغط على أي صف لفتح تفاصيله.`
      .split('\n')
      .map(l => {
        const i = l.indexOf('|');
        return [l.slice(0, i), l.slice(i + 1)];
      }),
  ),
);
const SK = 'nk-sort',
  getSort = t => {
    try {
      return JSON.parse(localStorage.getItem(SK) || '{}')[t] || { k: null, d: 1 };
    } catch (e) {
      return { k: null, d: 1 };
    }
  };
const setSort = (t, s) => {
  try {
    const o = JSON.parse(localStorage.getItem(SK) || '{}');
    s.k ? (o[t] = s) : delete o[t];
    localStorage.setItem(SK, JSON.stringify(o));
  } catch (e) {}
};
let CSVR = null;
function exportCSV() {
  if (!CSVR || !CSVR.R.length) return toast(L('Nothing to export.'), 1);
  const { t, R, vis } = CSVR,
    q = v => {
      const x = String(v ?? '');
      return /[",\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x;
    };
  const cell = (r, k) => {
    const c = S[t].cols[k];
    if (r[k] == null || r[k] === '') return '';
    if (c?.type == 'fk') return lab(c.arg, r[k]);
    if (c?.type == 'b') return r[k] ? 'Yes' : 'No';
    return isoDT(String(r[k]));
  };
  const out =
    '\ufeff' +
    [vis.map(k => q(L(nice(k, t)))).join(','), ...R.map(r => vis.map(k => q(cell(r, k))).join(','))].join(
      '\r\n',
    );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([out], { type: 'text/csv;charset=utf-8' }));
  a.download = `${t.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2e3);
  toast(L('CSV file downloaded'));
}
/* wrap search matches in <mark> (text nodes only, so links and tags keep working) */
function markQ(root, q) {
  if (!q) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: n =>
        n.parentNode.closest('tbody td:not(.act)') && n.nodeValue.toLowerCase().includes(q) ? 1 : 2,
    }),
    ns = [];
  while (w.nextNode()) ns.push(w.currentNode);
  for (const n of ns) {
    const v = n.nodeValue,
      lv = v.toLowerCase(),
      f = document.createDocumentFragment();
    let i = 0,
      j;
    while ((j = lv.indexOf(q, i)) > -1) {
      f.append(v.slice(i, j));
      const m = document.createElement('mark');
      m.textContent = v.slice(j, j + q.length);
      f.append(m);
      i = j + q.length;
    }
    f.append(v.slice(i));
    n.replaceWith(f);
  }
}
function helpDlg() {
  const d = $('#cfm'),
    row = (k, l) => `<li><span>${L(l)}</span><span>${k.map(x => `<kbd>${x}</kbd>`).join(' ')}</span></li>`;
  d.innerHTML = `<div><div class="dh"><h2 id="ct">${L('Keyboard shortcuts')}</h2><button type="button" class="ib" value="0" aria-label="${L('Close')}" onclick="this.closest('dialog').close()">${ic('x', 18)}</button></div><ul class="keys" id="cm">${row(['Ctrl', 'K'], 'Open global search') + row(['/'], 'Search this table') + row(['N'], 'Add a new record') + row(['G', 'D'], 'Go to dashboard') + row(['?'], 'Show this help') + row(['Esc'], 'Close dialog')}</ul><p class="msg">${L('Click any row to open its details.')}</p></div>`;
  d.onclose = null;
  d.showModal();
}
function initExtras() {
  $('#dlg').addEventListener('cancel', e => {
    if ($('#dlg')._dirty?.()) {
      e.preventDefault();
      close();
    }
  });
  $('#dlg').addEventListener('close', () => {
    $('#dlg')._dirty = null;
  });
  document.addEventListener('click', e => {
    if (e.target.closest('#csv')) exportCSV();
  });
  $('.hact').insertAdjacentHTML(
    'afterbegin',
    `<button id="kh" class="ib" type="button" aria-label="${L('Keyboard shortcuts')}" title="${L('Keyboard shortcuts')} (?)">${ic('keyb', 20)}</button>`,
  );
  $('#kh').onclick = helpDlg;
  document.body.insertAdjacentHTML(
    'beforeend',
    `<button id="top" class="ib" type="button" aria-label="${L('Back to top')}" title="${L('Back to top')}" hidden>${ic('up', 20)}</button>`,
  );
  const tp = $('#top');
  tp.onclick = () =>
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  addEventListener(
    'scroll',
    () => {
      tp.hidden = scrollY < 500;
    },
    { passive: true },
  );
  let g = 0;
  addEventListener('keydown', e => {
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) ||
      document.querySelector('dialog[open]')
    )
      return;
    const k = e.key.toLowerCase();
    if (k == '?') {
      e.preventDefault();
      helpDlg();
    } else if (k == 'n' && $('#add')) {
      e.preventDefault();
      $('#add').click();
    } else if (g && k == 'd') {
      location.hash = '#/';
    }
    g = k == 'g' ? setTimeout(() => (g = 0), 900) : 0;
  });
}
Object.assign(P, {
  keyb: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
  up: 'M12 19V5M5 12l7-7 7 7',
});

addEventListener('hashchange', go);
initPlatform();
nav();
initExtras();
loadAll()
  .then(go)
  .catch(e => {
    $('#view').innerHTML =
      `<div class="card"><h3>Can’t load the data</h3><p>${esc(e.message)}</p><p>Make sure the Flask server is running (python app.py) and SQL Server is reachable, then reload this page.</p></div>`;
  });
