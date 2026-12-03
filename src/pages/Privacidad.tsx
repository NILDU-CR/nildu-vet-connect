import LegalDocument from "@/components/LegalDocument";
import type { Documento, Seccion } from "@/components/LegalDocument";
import { correoSoporte } from "@/lib/contact";
import type { Lang } from "@/lib/i18n";

// Borrador sin revisión legal (2026-11-23; las secciones 6, Google Analytics, y 7, Cloudflare Turnstile, se agregaron el
// 2026-12-02, y la 8, cookies y datos en el navegador, el 2026-12-03). Antes de publicarlo debe revisarlo un abogado.
// Versión resumida: el acuerdo con cada veterinaria sobre los datos de sus clientes está en la sección 6 de los
// términos. Lo que dice sale del código de Nildu (rama dev) y de la Ley 8968 y su Reglamento 37554-JP; si cambia una
// medida de seguridad, el acceso del soporte o un criterio de conservación, hay que revisar las secciones 3 y 4 y,
// en los términos, las secciones 6, 7, 9 y 16, que dicen lo mismo.
// La sección 6 describe la propiedad "Nildu landing" de Google Analytics y src/lib/analytics.ts: si cambia la
// retención (14 meses), se activa Google Signals o alguna función publicitaria, o cambia lo que se envía a Google, hay
// que revisarla; la 7 describe src/components/Captcha.tsx y la verificación del token en src/server/lead.ts. La 8 dice
// todo lo que el sitio guarda en el navegador: las cookies de Google Analytics (solo en nildu.com y www.nildu.com y desde
// el lanzamiento, src/lib/analytics.ts) y lo que pueda guardar Turnstile en su marco; el sitio no usa localStorage ni
// sessionStorage (el idioma va en la URL, src/lib/rutas.ts). Si el código empieza a guardar algo, hay que agregarlo
// ahí. Las tres van antes de "Cambios a esta política" para no mover las secciones 3 y 4, que citan los términos.
// El texto que vale es el español; la versión en inglés es una traducción de referencia y debe decir lo mismo,
// sección por sección.

const seccionesEs: Seccion[] = [
  {
    titulo: "1. Datos que trata Nildu",
    contenido: [
      "Nildu recopila solo los datos necesarios para prestar el servicio:",
      {
        lista: [
          "Formulario de demo: nombre, apellido, correo, teléfono, país y nombre de la veterinaria.",
          "Cuenta de usuario: nombre, correo, rol y contraseña.",
          "Datos técnicos: dirección IP, navegador, accesos y errores, para proteger y mantener el servicio.",
          "Uso de este sitio web: páginas que visitas, dispositivo, navegador y ubicación aproximada, con Google Analytics (sección 6).",
          "Datos que cada veterinaria registra sobre sus clientes y sus mascotas: contacto de los dueños, historia clínica, citas y facturas.",
        ],
      },
      "Los datos del formulario y de la cuenta son obligatorios: sin ellos Nildu no puede contactarte ni darte acceso.",
    ],
  },
  {
    titulo: "2. Para qué se usan",
    contenido: [
      {
        lista: [
          "Prestar el servicio, dar soporte y controlar el acceso según el rol de cada usuario.",
          "Responder las solicitudes de demo y facturar la suscripción.",
          "Proteger el servicio, investigar incidentes y corregir errores.",
          "Avisar de cambios en el servicio o en esta política.",
          "Enviar, por cuenta de cada veterinaria, los correos de citas y los comprobantes electrónicos, y transmitir los comprobantes a Hacienda.",
          "Entender cómo se usa este sitio web y mejorarlo.",
        ],
      },
      "Nildu no vende datos personales ni los usa para publicidad de terceros. Solo los comparte con los proveedores que necesita para operar el servicio y este sitio web, como el alojamiento en la nube (también fuera de Costa Rica), el envío de correos, la medición de visitas a este sitio y la verificación del formulario de demo contra bots, y con las autoridades cuando la ley lo exija.",
    ],
  },
  {
    titulo: "3. Resguardo de datos",
    contenido: [
      "Nildu protege los datos con medidas técnicas y administrativas: conexiones cifradas, cuentas individuales con permisos por rol, bloqueo tras varios intentos fallidos de inicio de sesión, copias de seguridad y registro de accesos.",
      "El soporte de Nildu solo accede a la cuenta de una veterinaria a solicitud directa del suscriptor. Cada ingreso y acción queda registrado.",
    ],
  },
  {
    titulo: "4. Cuánto tiempo se guardan",
    contenido: [
      "Nildu conserva los datos personales solo mientras sean necesarios para los fines de esta política, según estos criterios:",
      {
        lista: [
          "Cuentas y uso de la plataforma: mientras la cuenta esté activa y la suscripción vigente. Al cerrarse la cuenta, se eliminan o se anonimizan cuando ya no son necesarios.",
          "Datos de los clientes y mascotas de una veterinaria: la veterinaria es la responsable de esta información y Nildu la trata por cuenta de ella y según sus instrucciones. Al cancelarse la suscripción, la veterinaria puede descargarlos y después se eliminan de los sistemas de Nildu.",
          "Copias de seguridad: los datos eliminados pueden seguir en las copias hasta que estas se sobrescriban en su ciclo normal; mientras tanto quedan bloqueados y no se usan.",
          "Facturación y registros contables y fiscales: durante los plazos que exija la legislación vigente, aun después de cerrada la cuenta.",
          "Obligaciones legales y reclamos: si la ley obliga a conservar algún dato, o si es necesario para atender un reclamo, como los registros de seguridad, queda bloqueado hasta que venza el plazo correspondiente.",
        ],
      },
      "Vencidos esos plazos, los datos se eliminan de forma segura o se anonimizan de forma irreversible.",
    ],
  },
  {
    titulo: "5. Eliminación de datos",
    contenido: [
      `Puedes pedir en cualquier momento y sin costo ver, corregir o eliminar tus datos o tu cuenta, o revocar tu consentimiento. Escribe a ${correoSoporte.es} con el asunto «Solicitud de datos personales» e indica:`,
      {
        lista: [
          "Tu nombre completo.",
          "El correo asociado a tu cuenta.",
          "Qué quieres hacer: ver, corregir o eliminar tus datos (toda la cuenta o solo algunos), o revocar tu consentimiento.",
        ],
      },
      "Nildu atenderá tu solicitud sin demora y dentro del plazo que fija la ley vigente. Antes de hacerlo, puede pedirte información para verificar tu identidad.",
      "Al eliminar tu cuenta se borran tus datos de perfil y tus credenciales de acceso. Solo se conserva lo que la ley obliga a guardar o lo necesario para atender reclamos, como la facturación y los registros de seguridad; esa información queda bloqueada y se elimina al vencer su plazo.",
      "Si eres cliente de una veterinaria que usa Nildu, el expediente de tu mascota y tus datos de contacto pertenecen a esa veterinaria, que es la responsable de tratarlos. Dirige tu solicitud directamente a ella; Nildu la ayudará a atenderla dentro del plazo que fija la ley vigente.",
    ],
  },
  {
    titulo: "6. Google Analytics en este sitio web",
    contenido: [
      "Este sitio web (www.nildu.com) usa Google Analytics, un servicio de Google LLC, para entender cómo lo usan quienes lo visitan y mejorarlo: qué páginas se ven más, cómo llegan a ellas y qué partes funcionan mejor. Esta sección se refiere solo a este sitio web.",
      "Google Analytics recopila:",
      {
        lista: [
          "Cómo usas el sitio: las páginas que visitas, desde dónde llegaste, cuánto tiempo te quedas, hasta dónde te desplazas, los enlaces a otros sitios que abres y si empiezas a llenar el formulario de demo y lo envías (sin su contenido).",
          "Tu dispositivo y tu navegador: tipo de dispositivo, sistema operativo, navegador, idioma y tamaño de pantalla.",
          "Tu ubicación aproximada (país, región o ciudad), que Google calcula a partir de tu dirección IP. Google Analytics no guarda la dirección IP.",
        ],
      },
      "Para reconocer tu navegador de una visita a otra, Google Analytics guarda en él cookies de este sitio, como _ga y _ga_09E8Q9LN72, que duran hasta dos años si no las borras. Llevan un identificador al azar, no tu nombre ni tu correo.",
      "Nildu no envía a Google tu nombre, tu correo, tu teléfono, el nombre de tu veterinaria ni nada de lo que escribes en el formulario. Cuando envías una solicitud de demo, Google Analytics solo registra que se envió, con el plan que armaste en Precios (periodo, número de usuarios y monto) y el idioma de la página.",
      "Google trata estos datos como proveedor de Nildu y puede hacerlo en servidores en Estados Unidos y en otros países. Nildu no usa las funciones publicitarias de Google Analytics ni Google Signals. Puedes ver [cómo usa Google la información de los sitios que usan sus servicios](https://policies.google.com/technologies/partner-sites).",
      "Los datos de cada visita se conservan en Google Analytics durante 14 meses y luego se eliminan; después solo quedan los totales de los informes, como el número de visitas por mes.",
      "Si no quieres que se mida tu visita:",
      {
        lista: [
          "Bloquea o borra las cookies de este sitio en la configuración de tu navegador.",
          "Instala el [complemento de inhabilitación de Google Analytics](https://tools.google.com/dlpage/gaoptout), que ofrece Google para los navegadores de computadora.",
        ],
      },
      "El sitio funciona igual si lo haces.",
    ],
  },
  {
    titulo: "7. Verificación del formulario de demo (Cloudflare Turnstile)",
    contenido: [
      "Para distinguir a las personas de los programas automáticos (bots), el formulario de demo usa Cloudflare Turnstile, un servicio de Cloudflare, Inc. Se carga cuando empiezas a llenar el formulario y analiza tu dirección IP y señales de tu navegador y tu dispositivo. Es invisible: no muestra nada ni te pide hacer nada. Al enviar el formulario, Nildu le pide a Cloudflare que confirme la verificación, con tu dirección IP, y solo recibe si pasó o no.",
      "Cloudflare trata estos datos según su [política de privacidad](https://www.cloudflare.com/privacypolicy/) y su [anexo de privacidad de Turnstile](https://www.cloudflare.com/turnstile-privacy-policy/) (Turnstile Privacy Addendum), y puede hacerlo en servidores fuera de Costa Rica.",
    ],
  },
  {
    titulo: "8. Cookies y datos guardados en tu navegador",
    contenido: [
      "Este sitio web guarda en tu navegador solo esto:",
      {
        lista: [
          "Las cookies de Google Analytics, _ga y _ga_09E8Q9LN72 (sección 6). Solo se guardan cuando visitas www.nildu.com y solo desde el lanzamiento del sitio: mientras www.nildu.com muestra la página de «Próximamente», Google Analytics no se carga.",
          "Lo que guarde Cloudflare Turnstile (sección 7), que se carga solo cuando empiezas a llenar el formulario de demo. Funciona dentro de un marco de Cloudflare (challenges.cloudflare.com) y puede guardar en tu navegador datos propios para hacer la verificación. Esos datos son de Cloudflare, Nildu no los lee, y se rigen por las políticas de Cloudflare que cita la sección 7.",
        ],
      },
      "Nada más: este sitio no usa otras cookies ni guarda datos en el almacenamiento local de tu navegador (localStorage o sessionStorage). El idioma que eliges va en la dirección de cada página (por ejemplo, www.nildu.com/en en inglés), no en tu navegador.",
      "Puedes bloquear o borrar las cookies y los datos de los sitios en la configuración de tu navegador, y evitar Google Analytics con el complemento de inhabilitación de la sección 6. El sitio funciona igual sin las cookies de Google Analytics. Si tu navegador bloquea Cloudflare Turnstile, es posible que el formulario de demo no se pueda enviar; en ese caso, el formulario te ofrece escribirnos por correo o por WhatsApp.",
    ],
  },
  {
    titulo: "9. Cambios a esta política",
    contenido: [
      "Nildu puede actualizar esta política; la fecha de la última versión aparece al inicio. Si un cambio es importante, Nildu lo avisará por correo a los clientes activos.",
    ],
  },
];

const seccionesEn: Seccion[] = [
  {
    titulo: "1. Data Nildu processes",
    contenido: [
      "Nildu collects only the data it needs to provide the service:",
      {
        lista: [
          "Demo form: first name, last name, email, phone, country and veterinary clinic name.",
          "User account: name, email, role and password.",
          "Technical data: IP address, browser, access records and errors, to protect and maintain the service.",
          "Use of this website: pages you visit, device, browser and approximate location, through Google Analytics (section 6).",
          "Data each vet clinic records about its clients and their pets: owners' contact details, medical records, appointments and invoices.",
        ],
      },
      "The demo form and account details are required: without them Nildu cannot contact you or give you access.",
    ],
  },
  {
    titulo: "2. What the data is used for",
    contenido: [
      {
        lista: [
          "Providing the service and support, and controlling access according to each user's role.",
          "Responding to demo requests and billing the subscription.",
          "Protecting the service, investigating incidents and fixing errors.",
          "Notifying you of changes to the service or to this policy.",
          "Sending appointment emails and electronic receipts on behalf of each vet clinic, and submitting receipts to the Ministry of Finance (Hacienda).",
          "Understanding how this website is used and improving it.",
        ],
      },
      "Nildu does not sell personal data or use it for third-party advertising. It shares it only with the providers it needs to run the service and this website, such as cloud hosting (also outside Costa Rica), email delivery, measuring visits to this website and checking the demo form against bots, and with authorities when the law requires it.",
    ],
  },
  {
    titulo: "3. Data safeguarding",
    contenido: [
      "Nildu protects data with technical and administrative measures: encrypted connections, individual accounts with role-based permissions, lockout after several failed sign-in attempts, backups and access logging.",
      "Nildu support only accesses a vet clinic's account at the subscriber's direct request. Every sign-in and action is logged.",
    ],
  },
  {
    titulo: "4. How long the data is kept",
    contenido: [
      "Nildu keeps personal data only as long as it is needed for the purposes of this policy, according to these criteria:",
      {
        lista: [
          "Accounts and platform use: while the account is active and the subscription is in force. When the account is closed, the data is deleted or anonymized once it is no longer needed.",
          "Data about a vet clinic's clients and pets: the vet clinic is responsible for this information, and Nildu processes it on the vet clinic's behalf and following its instructions. When the subscription is cancelled, the vet clinic can download it, and it is then deleted from Nildu's systems.",
          "Backups: deleted data may remain in backups until they are overwritten in their normal cycle; until then it is blocked and not used.",
          "Billing, accounting and tax records: for the periods required by current law, even after the account is closed.",
          "Legal obligations and claims: if the law requires keeping some data, or it is needed to handle a claim, such as security records, it stays blocked until the relevant period ends.",
        ],
      },
      "Once those periods end, the data is securely deleted or irreversibly anonymized.",
    ],
  },
  {
    titulo: "5. Data deletion",
    contenido: [
      `You can ask at any time, free of charge, to see, correct or delete your data or your account, or to withdraw your consent. Write to ${correoSoporte.en} with the subject "Personal data request" and include:`,
      {
        lista: [
          "Your full name.",
          "The email linked to your account.",
          "What you want to do: see, correct or delete your data (the whole account or only some data), or withdraw your consent.",
        ],
      },
      "Nildu will handle your request without delay and within the period set by current law. Before doing so, it may ask for information to verify your identity.",
      "Deleting your account erases your profile data and sign-in credentials. Nildu keeps only what the law requires or what is needed to handle claims, such as billing and security records; that information is blocked and deleted when its period ends.",
      "If you are a client of a veterinary clinic that uses Nildu, your pet's record and your contact details belong to that vet clinic, which is responsible for processing them. Send your request directly to the vet clinic; Nildu will help it respond within the period set by current law.",
    ],
  },
  {
    titulo: "6. Google Analytics on this website",
    contenido: [
      "This website (www.nildu.com) uses Google Analytics, a service of Google LLC, to understand how visitors use it and to improve it: which pages are viewed most, how people reach them and which parts work best. This section applies only to this website.",
      "Google Analytics collects:",
      {
        lista: [
          "How you use the site: the pages you visit, where you came from, how long you stay, how far you scroll, the links to other sites you open, and whether you start filling in the demo form and send it (without its content).",
          "Your device and browser: device type, operating system, browser, language and screen size.",
          "Your approximate location (country, region or city), which Google estimates from your IP address. Google Analytics does not store the IP address.",
        ],
      },
      "To recognize your browser from one visit to the next, Google Analytics stores cookies for this site in it, such as _ga and _ga_09E8Q9LN72, which last up to two years unless you delete them. They hold a random identifier, not your name or email.",
      "Nildu does not send Google your name, email, phone number, your vet clinic's name or anything you type in the form. When you send a demo request, Google Analytics only records that it was sent, with the plan you built in Pricing (billing period, number of users and amount) and the page language.",
      "Google processes this data as Nildu's provider and may do so on servers in the United States and other countries. Nildu does not use Google Analytics advertising features or Google Signals. You can read [how Google uses information from sites that use its services](https://policies.google.com/technologies/partner-sites).",
      "Data about each visit is kept in Google Analytics for 14 months and then deleted; after that, only report totals remain, such as the number of visits per month.",
      "If you don't want your visit measured:",
      {
        lista: [
          "Block or delete this site's cookies in your browser settings.",
          "Install the [Google Analytics opt-out browser add-on](https://tools.google.com/dlpage/gaoptout), which Google offers for desktop browsers.",
        ],
      },
      "The site works the same if you do.",
    ],
  },
  {
    titulo: "7. Demo form verification (Cloudflare Turnstile)",
    contenido: [
      "To tell people apart from automated programs (bots), the demo form uses Cloudflare Turnstile, a service of Cloudflare, Inc. It loads when you start filling in the form and analyzes your IP address and signals from your browser and device. It is invisible: it shows nothing and doesn't ask you to do anything. When you send the form, Nildu asks Cloudflare to confirm the verification, including your IP address, and only learns whether it passed.",
      "Cloudflare processes this data under its [privacy policy](https://www.cloudflare.com/privacypolicy/) and its [Turnstile Privacy Addendum](https://www.cloudflare.com/turnstile-privacy-policy/), and may do so on servers outside Costa Rica.",
    ],
  },
  {
    titulo: "8. Cookies and data stored in your browser",
    contenido: [
      "This website stores only the following in your browser:",
      {
        lista: [
          "The Google Analytics cookies, _ga and _ga_09E8Q9LN72 (section 6). They are stored only when you visit www.nildu.com and only from the site's launch: while www.nildu.com shows the “Coming soon” page, Google Analytics is not loaded.",
          "Whatever Cloudflare Turnstile stores (section 7), which loads only when you start filling in the demo form. It runs inside a Cloudflare frame (challenges.cloudflare.com) and may store its own data in your browser to perform the verification. That data belongs to Cloudflare, Nildu does not read it, and it is governed by the Cloudflare policies cited in section 7.",
        ],
      },
      "Nothing else: this website uses no other cookies and stores no data in your browser's local storage (localStorage or sessionStorage). The language you choose is part of each page's address (for example, www.nildu.com/en for English), not stored in your browser.",
      "You can block or delete cookies and site data in your browser settings, and avoid Google Analytics with the opt-out add-on in section 6. The site works the same without the Google Analytics cookies. If your browser blocks Cloudflare Turnstile, the demo form may not be sent; in that case, the form offers you to write to us by email or WhatsApp.",
    ],
  },
  {
    titulo: "9. Changes to this policy",
    contenido: [
      "Nildu may update this policy; the date of the latest version appears at the top. If a change is significant, Nildu will notify active customers by email.",
    ],
  },
];

const documento: Record<Lang, Documento> = {
  es: {
    titulo: "Política de privacidad",
    actualizado: "3 de diciembre de 2026",
    intro: [
      "Esta política explica qué datos personales trata Nildu en este sitio (www.nildu.com) y en el software Nildu (nildu.app), para qué los usa, con quién los comparte y cómo los protege. Al enviar el formulario de demo o crear tu cuenta, aceptas esta política. Puedes revocar tu consentimiento en cualquier momento.",
    ],
    secciones: seccionesEs,
  },
  en: {
    titulo: "Privacy Policy",
    actualizado: "December 3, 2026",
    intro: [
      "This policy explains what personal data Nildu processes on this website (www.nildu.com) and in the Nildu software (nildu.app), what it uses it for, who it shares it with and how it protects it. By submitting the demo form or creating your account, you accept this policy. You can withdraw your consent at any time.",
    ],
    secciones: seccionesEn,
  },
};

const Privacidad = () => <LegalDocument documento={documento} />;

export default Privacidad;
