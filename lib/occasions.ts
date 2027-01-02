/** مناسبات سعودية قادمة. التواريخ الهجرية تقديرية حتى يثبت الهلال */
export const OCCASIONS = [
  { date: "2027-02-08", name: "أول رمضان", tip: "جدول محتوى الشهر قبل ما يبدأ.", approx: true },
  { date: "2027-02-22", name: "يوم التأسيس", tip: "قصة بداية جهتكم، بنفس روح اليوم.", approx: false },
  { date: "2027-03-10", name: "عيد الفطر", tip: "معايدة من الفريق.", approx: true },
  { date: "2027-03-11", name: "يوم العلم", tip: "منشور قصير بهوية خضراء.", approx: false },
  { date: "2027-05-16", name: "عيد الأضحى", tip: "معايدة وخبر الإجازة.", approx: true },
  { date: "2027-09-23", name: "اليوم الوطني", tip: "إنجازات السنة بأرقامها.", approx: false },
  { date: "2027-10-05", name: "يوم المعلم", tip: "شكر لمن درّب وعلّم.", approx: false },
];
export const upcoming = (today: string) => OCCASIONS.filter((o) => o.date >= today);
