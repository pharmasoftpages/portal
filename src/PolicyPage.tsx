import { Show } from 'solid-js';
import { buildContactLinks } from './compliance';
import { type Lang } from './i18n';
import { CONTACT_EMAIL, CONTACT_WHATSAPP } from './registry';

export type PolicyType = 'privacy' | 'terms';

export function buildPolicyHash(policy: PolicyType): string {
  return `#${policy}`;
}

export function parsePolicyHash(hash: string): PolicyType | null {
  const clean = hash.replace(/^#/, '').split('?')[0].trim().toLowerCase();
  if (clean === 'privacy' || clean === 'privacy.html') return 'privacy';
  if (clean === 'terms' || clean === 'terms.html') return 'terms';
  return null;
}

interface Props {
  policy: PolicyType;
  lang?: Lang;
  onBack: () => void;
  onSwitchPolicy: (policy: PolicyType) => void;
}

export function PolicyPage(props: Props) {
  const lang = () => props.lang ?? 'en';
  const links = () => buildContactLinks(CONTACT_WHATSAPP, CONTACT_EMAIL, 'PharmaSoft Pages Policy Inquiry');

  return (
    <main class="spa-page">
      <div class="spa-page-inner spa-page-inner--wide">
        <button type="button" class="btn spa-back-btn" onClick={props.onBack}>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
          </svg>
          <span>{lang() === 'hi' ? 'वापस जाएँ' : 'Back'}</span>
        </button>

        <Show when={props.policy === 'privacy'}>
          <article class="card spa-card policy-body">
            <header class="spa-card-header">
              <h1 class="spa-title">{lang() === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</h1>
              <p class="muted" style={{ margin: '4px 0 0' }}>
                {lang() === 'hi'
                  ? 'प्रभावी तिथि: 29 दिसंबर 2026 · PharmaSoft Pages'
                  : 'Effective Date: December 29, 2026 · PharmaSoft Pages'}
              </p>
            </header>

            <Show
              when={lang() === 'en'}
              fallback={
                <>
                  <p>
                    PharmaSoft Pages (&ldquo;हम&rdquo; या &ldquo;हमारा&rdquo;) उत्तर प्रदेश की रिटेल और अस्पताल फ़ार्मेसियों के लिए
                    एक स्वतंत्र अनुपालन प्रदर्शन सेवा प्रदान करता है। यह गोपनीयता नीति बताती है कि हम कौन सी जानकारी एकत्र करते हैं,
                    उसका उपयोग और सुरक्षा कैसे करते हैं, सार्वजनिक रूप से क्या दिखाई देता है, और आप अपनी जानकारी कैसे प्रबंधित या हटा सकते हैं।
                    PharmaSoft Pages किसी भी सरकारी निकाय या UPFSDA से संबद्ध, जारी या समर्थित नहीं है।
                  </p>

                  <h2>1. हम कौन सी जानकारी एकत्र करते हैं</h2>
                  <ul>
                    <li><strong>खाता जानकारी:</strong> जब आप अपनी फ़ार्मेसी लिस्टिंग प्रबंधित करने के लिए साइन इन करते हैं, तो प्रमाणीकरण और स्वामित्व बनाए रखने के लिए हम आपका नाम और ईमेल पता जैसी मूल खाता जानकारी प्राप्त करते हैं।</li>
                    <li><strong>फ़ार्मेसी और लाइसेंस विवरण:</strong> आपके सार्वजनिक पेज के लिए आपके द्वारा दिया गया विवरण — जैसे फ़ार्मेसी का नाम, प्रकार, ड्रग लाइसेंस संख्या, लाइसेंसधारी का नाम, परिसर का पता, और वैकल्पिक Form 20/21 लाइसेंस रिकॉर्ड।</li>
                    <li><strong>फ़ार्मासिस्ट विवरण:</strong> नियुक्त फ़ार्मासिस्ट का नाम, पंजीकरण संख्या, वैकल्पिक पासपोर्ट फ़ोटो, और WhatsApp सत्यापन के लिए उपयोग किया जाने वाला मोबाइल नंबर।</li>
                    <li><strong>स्टॉक और मूल्य सूची:</strong> दवाओं की सूची, उपलब्धता, और मूल्य जो आप सार्वजनिक अनुपालन प्रदर्शन के लिए प्रकाशित करना चुनते हैं।</li>
                    <li><strong>सत्यापन रिकॉर्ड:</strong> ऑनबोर्डिंग के दौरान मोबाइल नंबर पर नियंत्रण की पुष्टि करने के लिए अस्थायी सत्यापन रिकॉर्ड। हम असंबंधित WhatsApp संदेशों की स्थायी प्रतियाँ नहीं रखते।</li>
                    <li><strong>विवाद और सहायता संचार:</strong> दुरुपयोग की रिपोर्ट, लाइसेंस समीक्षा अनुरोध, या WhatsApp/ईमेल के माध्यम से सहायता टीम से साझा की गई जानकारी।</li>
                  </ul>

                  <h2>2. हम जानकारी का उपयोग कैसे करते हैं</h2>
                  <ul>
                    <li>आपकी फ़ार्मेसी का सार्वजनिक अनुपालन पेज और प्रिंट करने योग्य QR पोस्टर बनाने, प्रकाशित करने और बनाए रखने के लिए।</li>
                    <li>ऑनबोर्डिंग के दौरान खाते और मोबाइल नंबर के स्वामित्व की पुष्टि करने के लिए।</li>
                    <li>डुप्लिकेट लाइसेंस दावों, अनधिकृत लिस्टिंग, प्रतिरूपण और सेवा के दुरुपयोग को रोकने के लिए।</li>
                    <li>सहायता अनुरोधों, लाइसेंस विवादों और कानूनी या नियामक प्रश्नों का जवाब देने के लिए।</li>
                    <li>सेवा की विश्वसनीयता और सुरक्षा को संचालित करने, बनाए रखने और सुधारने के लिए।</li>
                  </ul>

                  <h2>3. सार्वजनिक रूप से प्रदर्शित जानकारी</h2>
                  <p>
                    इस सेवा का उद्देश्य लिंक या QR कोड के माध्यम से एक सार्वजनिक अनुपालन पेज उपलब्ध कराना है। आप जो भी फ़ार्मेसी नाम, पता,
                    ड्रग लाइसेंस विवरण, फ़ार्मासिस्ट विवरण, फ़ोटो और स्टॉक/मूल्य सूची प्रकाशित करते हैं, वह आगंतुकों, ग्राहकों और निरीक्षकों को दिखाई देगा।
                    ऐसी संवेदनशील व्यक्तिगत जानकारी अपलोड न करें जिसे आप सार्वजनिक नहीं करना चाहते।
                  </p>

                  <h2>4. तृतीय-पक्ष सेवाएँ</h2>
                  <p>
                    खाता प्रमाणीकरण, उपयोगकर्ता-नियंत्रित रिकॉर्ड संग्रहण, मोबाइल सत्यापन हेतु WhatsApp संदेश वितरण और सेवा होस्टिंग जैसी मुख्य
                    सुविधाओं के लिए हम विश्वसनीय तृतीय-पक्ष सेवा प्रदाताओं पर निर्भर करते हैं। आपका डेटा विज्ञापनदाताओं, डेटा ब्रोकर्स या असंबंधित
                    तृतीय पक्षों को नहीं बेचा जाता है।
                  </p>

                  <h2>5. डेटा सुरक्षा और प्रतिधारण</h2>
                  <ul>
                    <li>हम अनधिकृत पहुँच, परिवर्तन या दुरुपयोग से खाता पहुँच, सत्यापन प्रक्रियाओं और डायरेक्टरी रिकॉर्ड की सुरक्षा के लिए उचित तकनीकी और प्रशासनिक उपाय अपनाते हैं।</li>
                    <li>प्रकाशित फ़ार्मेसी रिकॉर्ड आपकी लिस्टिंग सक्रिय रहने तक उपलब्ध रहते हैं। अस्थायी सत्यापन रिकॉर्ड निर्धारित समय सीमा के बाद स्वतः समाप्त हो जाते हैं।</li>
                    <li>डुप्लिकेट दावों को रोकने के लिए हम कुंजीबद्ध एकतरफ़ा सत्यापन डाइजेस्ट (keyed HMAC-SHA256 डाइजेस्ट, जिनसे मूल ईमेल या मोबाइल नंबर निकालना संभव नहीं) सार्वजनिक इंडेक्स शार्ड में रखते हैं; विवाद रिपोर्ट अलग से निजी संग्रहण में रखी जाती हैं। कच्चा ईमेल पता या मोबाइल नंबर कभी सार्वजनिक इंडेक्स में प्रकाशित नहीं किया जाता।</li>
                  </ul>

                  <h2>6. आपके विकल्प, पहुँच और हटाना</h2>
                  <ul>
                    <li><strong>संपादन या अपडेट:</strong> आप कभी भी साइन इन करके अपना फ़ार्मेसी प्रोफ़ाइल, फ़ार्मासिस्ट विवरण, फ़ोटो और स्टॉक/मूल्य सूची अपडेट कर सकते हैं।</li>
                    <li><strong>पहुँच रद्द करें:</strong> आप अपनी Google खाता सुरक्षा सेटिंग्स से कभी भी ऐप अनुमतियाँ रद्द कर सकते हैं।</li>
                    <li><strong>लिस्टिंग हटाना:</strong> आप अपने प्रकाशित रिकॉर्ड हटा सकते हैं या डायरेक्टरी लिस्टिंग हटाने के लिए नीचे दिए गए संपर्क विवरण के माध्यम से अनुरोध कर सकते हैं।</li>
                  </ul>

                  <h2>7. इस नीति में परिवर्तन</h2>
                  <p>
                    सेवा अपडेट या कानूनी आवश्यकताओं के अनुसार हम समय-समय पर इस गोपनीयता नीति को अपडेट कर सकते हैं। परिवर्तन होने पर इस पृष्ठ के
                    शीर्ष पर प्रभावी तिथि अपडेट की जाएगी।
                  </p>

                  <h2>8. शिकायत निवारण और संपर्क</h2>
                  <ul>
                    <li><strong>शिकायत डेस्क:</strong> PharmaSoft Pages Support</li>
                    <li><strong>फ़ोन / WhatsApp:</strong> <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">{links().whatsappDisplay}</a></li>
                    <li><strong>ईमेल:</strong> <a href={links().emailUrl}>{links().emailDisplay}</a></li>
                  </ul>
                </>
              }
            >
              <>
                <p>
                  PharmaSoft Pages (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) provides an independent
                  compliance display service for retail and hospital pharmacies in Uttar Pradesh. This Privacy Policy
                  explains what information we collect, how we use and protect it, what is displayed publicly, and how
                  you can manage or delete your information. PharmaSoft Pages is not affiliated with, issued by, or
                  endorsed by UPFSDA or any government authority.
                </p>

                <h2>1. Information We Collect</h2>
                <ul>
                  <li><strong>Account Information:</strong> When you sign in to manage a pharmacy listing, we receive basic account information such as your name and email address to authenticate you and maintain ownership of your listing.</li>
                  <li><strong>Pharmacy &amp; Licence Details:</strong> Information you submit to publish your storefront, including pharmacy name, pharmacy type, drug licence number, licensee name, premises address, and optional Form 20/21 licence records.</li>
                  <li><strong>Pharmacist Details:</strong> Appointed pharmacist name, registration number, optional passport photograph, and the mobile number used for WhatsApp verification.</li>
                  <li><strong>Stock &amp; Pricing Catalog:</strong> Medicine lists, stock availability, and pricing details you choose to publish for public compliance display.</li>
                  <li><strong>Verification Records:</strong> Temporary verification records generated to confirm control of the mobile number submitted during onboarding. We do not retain permanent copies of unrelated WhatsApp messages.</li>
                  <li><strong>Dispute &amp; Support Communications:</strong> Information you send when reporting misuse, requesting licence review, or contacting our support desk via WhatsApp or email.</li>
                </ul>

                <h2>2. How We Use Information</h2>
                <ul>
                  <li>Create, publish, and maintain your pharmacy&rsquo;s public compliance page and printable QR poster.</li>
                  <li>Verify account ownership and confirm mobile number ownership during onboarding.</li>
                  <li>Prevent duplicate licence claims, unauthorized listings, impersonation, and service abuse.</li>
                  <li>Respond to support requests, licence disputes, and legal or regulatory inquiries.</li>
                  <li>Operate, maintain, and improve the reliability and security of the service.</li>
                </ul>

                <h2>3. Publicly Displayed Information</h2>
                <p>
                  The purpose of the service is to provide a publicly accessible compliance page reachable via link or
                  QR code. Any pharmacy name, address, drug licence details, appointed pharmacist details, photograph,
                  and stock/pricing catalog that you choose to publish will be visible to visitors, customers, and
                  inspectors. Do not upload sensitive personal information that you do not intend to display publicly.
                </p>

                <h2>4. Third-Party Services</h2>
                <p>
                  We rely on established third-party service providers solely to deliver core functions such as account
                  authentication, user-controlled record storage, WhatsApp message delivery for mobile verification, and
                  service hosting. Your data is not sold to advertisers, data brokers, or unrelated third parties.
                </p>

                <h2>5. Data Security &amp; Retention</h2>
                <ul>
                  <li>We use reasonable technical and administrative safeguards to protect account access, verification workflows, and directory records from unauthorized access, alteration, or misuse.</li>
                  <li>Published pharmacy records remain available while your listing is active. Temporary verification records expire automatically after a short validity window.</li>
                  <li>To prevent duplicate claims, we store keyed one-way verification digests (HMAC-SHA256 tokens that cannot be reversed to raw emails or mobile numbers) in public index shards; dispute reports are kept separately in private storage. Raw owner email addresses and raw phone numbers are never published in index shards.</li>
                </ul>

                <h2>6. Your Choices, Access &amp; Deletion</h2>
                <ul>
                  <li><strong>Edit or Update:</strong> You may sign in at any time to update your pharmacy profile, pharmacist details, photograph, and stock/pricing catalog.</li>
                  <li><strong>Revoke Access:</strong> You may revoke app permissions at any time from your Google Account security settings.</li>
                  <li><strong>Remove Listing or Request Deletion:</strong> You may remove your published records or contact us using the details below to request removal of your directory listing or assistance with account deletion. We will review and act on verified requests within a reasonable timeframe.</li>
                </ul>

                <h2>7. Changes to This Policy</h2>
                <p>
                  We may update this Privacy Policy periodically to reflect service updates or legal requirements. When
                  we make changes, we will revise the Effective Date at the top of this page. Continued use of the
                  service after an update indicates acceptance of the revised policy.
                </p>

                <h2>8. Grievance Redressal &amp; Contact</h2>
                <p>
                  If you have questions about this Privacy Policy, wish to exercise your data rights, or need to report
                  unauthorized use of your pharmacy details, please contact us:
                </p>
                <ul>
                  <li><strong>Grievance Desk:</strong> PharmaSoft Pages Support</li>
                  <li><strong>Phone / WhatsApp:</strong> <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">{links().whatsappDisplay}</a></li>
                  <li><strong>Email:</strong> <a href={links().emailUrl}>{links().emailDisplay}</a></li>
                </ul>
              </>
            </Show>

            <p class="policy-crosslink">
              <button type="button" class="lp-link" onClick={() => props.onSwitchPolicy('terms')}>
                {lang() === 'hi' ? 'सेवा की शर्तें और शिकायत निवारण देखें' : 'View Terms of Service & Grievance Redressal'}
              </button>
            </p>
          </article>
        </Show>

        <Show when={props.policy === 'terms'}>
          <article class="card spa-card policy-body">
            <header class="spa-card-header">
              <h1 class="spa-title">
                {lang() === 'hi' ? 'सेवा की शर्तें और शिकायत निवारण' : 'Terms of Service & Grievance Redressal'}
              </h1>
              <p class="muted" style={{ margin: '4px 0 0' }}>
                {lang() === 'hi'
                  ? 'प्रभावी तिथि: 29 दिसंबर 2026 · PharmaSoft Pages'
                  : 'Effective Date: December 29, 2026 · PharmaSoft Pages'}
              </p>
            </header>

            <Show
              when={lang() === 'en'}
              fallback={
                <>
                  <p>
                    PharmaSoft Pages उत्तर प्रदेश की रिटेल और अस्पताल फ़ार्मेसियों के लिए एक स्वतंत्र अनुपालन प्रदर्शन टूल है।
                    यह UPFSDA या किसी भी सरकारी निकाय द्वारा जारी, स्वीकृत या समर्थित नहीं है।
                  </p>

                  <h2>1. फ़ार्मेसी की ज़िम्मेदारी</h2>
                  <ul>
                    <li>प्रत्येक फ़ार्मेसी मालिक अपने Form 20/21 ड्रग लाइसेंस विवरण, लाइसेंसधारी के नाम, परिसर के पते, नियुक्त फ़ार्मासिस्ट विवरण और साप्ताहिक स्टॉक व मूल्य अपडेट की सटीकता के लिए स्वयं ज़िम्मेदार है।</li>
                    <li>जिन लिस्टिंग्स का सत्यापन पूरा नहीं हुआ है, उन पर <em>सत्यापन लंबित</em> बैज प्रदर्शित होता है।</li>
                  </ul>

                  <h2>2. डुप्लिकेट लाइसेंस और दुरुपयोग विवाद</h2>
                  <ul>
                    <li>प्रत्येक खाता, मोबाइल नंबर, ड्रग लाइसेंस संख्या और फ़ार्मासिस्ट पंजीकरण को डुप्लिकेट दावों से रोका जाता है।</li>
                    <li>यदि आपको लगता है कि कोई लिस्टिंग आपके लाइसेंस, दुकान के नाम या फ़ार्मासिस्ट पंजीकरण का दुरुपयोग कर रही है, तो उस सार्वजनिक पेज पर <strong>इस लिस्टिंग पर आपत्ति दर्ज करें</strong> लिंक का उपयोग करें या नीचे दिए गए शिकायत डेस्क से संपर्क करें।</li>
                  </ul>

                  <h2>3. शिकायत निवारण और संपर्क</h2>
                  <ul>
                    <li><strong>शिकायत डेस्क:</strong> PharmaSoft Pages Support</li>
                    <li><strong>फ़ोन / WhatsApp:</strong> <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">{links().whatsappDisplay}</a></li>
                    <li><strong>ईमेल:</strong> <a href={links().emailUrl}>{links().emailDisplay}</a></li>
                  </ul>
                </>
              }
            >
              <>
                <p>
                  PharmaSoft Pages is an independent compliance display tool for retail and hospital pharmacies in Uttar
                  Pradesh. It is not issued, approved, or endorsed by UPFSDA or any government body.
                </p>

                <h2>1. Pharmacy Responsibility</h2>
                <ul>
                  <li>Each pharmacy owner is solely responsible for the accuracy of their Form 20/21 drug licence details, licensee name, premises address, appointed pharmacist credentials, and weekly stock &amp; pricing updates.</li>
                  <li>Listings that have not completed verification are displayed with a <em>Verification Pending</em> badge.</li>
                </ul>

                <h2>2. Duplicate Licence &amp; Misuse Disputes</h2>
                <ul>
                  <li>Each account, verified mobile number, drug licence number, and pharmacist registration is restricted against duplicate claims.</li>
                  <li>If you believe a listing misuses your licence, shop name, or pharmacist registration, submit a report via the <strong>Dispute this listing</strong> link on that public page or contact our grievance desk below with supporting Form 20/21 details.</li>
                </ul>

                <h2>3. Grievance Redressal &amp; Contact</h2>
                <ul>
                  <li><strong>Grievance Desk:</strong> PharmaSoft Pages Support</li>
                  <li><strong>Phone / WhatsApp:</strong> <a href={links().whatsappUrl} target="_blank" rel="noopener noreferrer">{links().whatsappDisplay}</a></li>
                  <li><strong>Email:</strong> <a href={links().emailUrl}>{links().emailDisplay}</a></li>
                </ul>
              </>
            </Show>

            <p class="policy-crosslink">
              <button type="button" class="lp-link" onClick={() => props.onSwitchPolicy('privacy')}>
                {lang() === 'hi' ? 'गोपनीयता नीति देखें' : 'View Privacy Policy'}
              </button>
            </p>
          </article>
        </Show>
      </div>
    </main>
  );
}
