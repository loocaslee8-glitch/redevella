// Intentionally contains no project brief, contact name, or payment link.
const copy = {
  en: [
    "We received your Redevella inquiry",
    "Thank you for contacting Redevella. We received your project inquiry.",
    "We’ll review your brief and follow up by email. If a short intro call would help, we can arrange one before preparing a written proposal with the agreed scope, deliverables, timeline, and price.",
    "This inquiry does not book a project, and no payment is due. Reply to this email if you’d like to add anything.",
  ],
  fr: [
    "Redevella a bien reçu votre demande",
    "Merci d’avoir contacté Redevella. Nous avons bien reçu votre demande de projet.",
    "Nous allons examiner votre dossier et vous répondrons par e-mail. Si un bref échange est utile, nous pourrons l’organiser avant de préparer une proposition écrite précisant le périmètre convenu, les livrables, le calendrier et le prix.",
    "Cette demande ne vaut pas réservation et aucun paiement n’est dû. Vous pouvez répondre à ce message pour ajouter des précisions.",
  ],
  de: [
    "Redevella hat Ihre Anfrage erhalten",
    "Vielen Dank für Ihre Nachricht. Wir haben Ihre Projektanfrage erhalten.",
    "Wir werden Ihre Angaben prüfen und uns per E-Mail melden. Falls ein kurzes Erstgespräch hilfreich ist, können wir es vereinbaren, bevor wir Ihnen ein schriftliches Angebot mit dem vereinbarten Umfang, den Leistungen, dem Zeitplan und dem Preis erstellen.",
    "Mit dieser Anfrage ist nichts gebucht, und es ist keine Zahlung fällig. Wenn Sie noch etwas ergänzen möchten, antworten Sie einfach auf diese E-Mail.",
  ],
  es: [
    "Redevella ha recibido su solicitud",
    "Gracias por contactar con Redevella. Hemos recibido su solicitud de proyecto.",
    "Revisaremos la información y le responderemos por correo electrónico. Si conviene una breve llamada inicial, podemos organizarla antes de preparar una propuesta por escrito con el alcance acordado, los entregables, el calendario y el precio.",
    "Esta solicitud no reserva un proyecto y no requiere ningún pago. Si quiere añadir algún detalle, responda a este correo.",
  ],
  pt: [
    "A Redevella recebeu seu pedido",
    "Agradecemos pelo contato. Recebemos seu pedido de projeto.",
    "Vamos analisar as informações e responder por e-mail. Se uma conversa inicial for útil, podemos agendá-la antes de preparar uma proposta por escrito com o escopo acordado, as entregas, o cronograma e o preço.",
    "Este pedido não reserva um projeto e não exige nenhum pagamento. Se quiser acrescentar alguma informação, responda a este e-mail.",
  ],
  ar: [
    "استلمت Redevella طلب مشروعك",
    "شكرًا لتواصلك معنا. لقد استلمنا طلب مشروعك.",
    "سنراجع التفاصيل ونتواصل معك عبر البريد الإلكتروني. وإذا كان من المفيد إجراء مكالمة تعريفية قصيرة، يمكننا ترتيبها قبل إعداد عرض مكتوب يوضح نطاق العمل المتفق عليه والمخرجات والجدول الزمني والسعر.",
    "هذا الطلب لا يحجز مشروعًا ولا يتطلب أي دفعة. يمكنك الرد على هذه الرسالة إذا أردت إضافة أي تفاصيل.",
  ],
  "zh-Hans": [
    "Redevella 已收到您的项目咨询",
    "感谢您联系 Redevella。我们已收到您的项目咨询。",
    "我们会查看您提供的信息，并通过电子邮件与您联系。如有需要，我们可以先安排一次简短的沟通，再根据双方商定的工作范围、交付内容、时间安排和价格拟定书面方案。",
    "提交咨询不等于预订项目，也无需付款。如需补充信息，请直接回复此邮件。",
  ],
};

export function getInquiryReceipt(locale) {
  const requestedLocale = locale === "zh" ? "zh-Hans" : locale;
  const [subject, ...paragraphs] = typeof requestedLocale === "string" && Object.hasOwn(copy, requestedLocale)
    ? copy[requestedLocale]
    : copy.en;
  return { subject, text: [...paragraphs, "Redevella"].join("\n\n") + "\n" };
}
