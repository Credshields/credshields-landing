// Mirrors the HubSpot form "1f620884-…". Option values are HubSpot's internal
// codes, so they must be updated here if the options are recreated in HubSpot.
export const hubspotSubmitUrl =
  "https://api.hsforms.com/submissions/v3/integration/submit/24889894/1f620884-f8c5-4883-b098-1352154c1bb0";

export type ReasonId = "eval" | "partner" | "press" | "analyst";

export const reasons: {
  id: ReasonId;
  value: string;
  label: string;
  orgLabel: string;
  titleHint: string;
  messageLabel: string;
  messageHint: string;
  submitLabel: string;
  doneTitle: string;
  doneText: string;
}[] = [
  {
    id: "eval",
    value: "1mJ0O3HgLCX4AIWKsbhRb",
    label: "I want to evaluate CredShields",
    orgLabel: "Company",
    titleHint: "CISO, AppSec lead, CTO",
    messageLabel: "Anything the demo should cover?",
    messageHint: "Applications in scope, release cadence, or tools in use today",
    submitLabel: "Book a demo",
    doneTitle: "Demo request received",
    doneText: "Pick a time now and the demo is booked. A CredShields engineer runs it on a live application.",
  },
  {
    id: "partner",
    value: "utlG9DrD2zljHluECN3Es",
    label: "I am interested in partnering with CredShields as a reseller or MSSP",
    orgLabel: "Company",
    titleHint: "Partnerships lead, founder",
    messageLabel: "About the business",
    messageHint: "Customer base, services offered, and the regions served",
    submitLabel: "Send partnership inquiry",
    doneTitle: "Inquiry received",
    doneText: "The CredShields partnerships team will reply by email.",
  },
  {
    id: "press",
    value: "JVbEsoZKVxE9rsAWHSxJm",
    label: "I have a press or media inquiry",
    orgLabel: "Publication or outlet",
    titleHint: "Reporter, editor",
    messageLabel: "What is the story about?",
    messageHint: "Topic, questions, and deadline",
    submitLabel: "Send media inquiry",
    doneTitle: "Inquiry received",
    doneText: "The CredShields team will reply by email before the deadline given.",
  },
  {
    id: "analyst",
    value: "qm-etEo452L3n9RAzkX6a",
    label: "I’m an industry analyst",
    orgLabel: "Firm",
    titleHint: "Analyst, research director",
    messageLabel: "What is the research about?",
    messageHint: "Topic, coverage area, and timeline for a briefing",
    submitLabel: "Request a briefing",
    doneTitle: "Request received",
    doneText: "The CredShields team will reply by email to set up a briefing.",
  },
];

export const demoFocus = [
  { value: "-0QB6gIZebEx9kkxMxF_0", label: "Web application" },
  { value: "nJ_VaWxYwMSyq7sbbNrOI", label: "API" },
  { value: "-kkpd8FC5kXgQfq7hDFQt", label: "Mobile app" },
  { value: "N2A0yydVb4WFbICu9i0eY", label: "Cloud" },
  { value: "0budwMJ0gyTtuPxu8MjW2", label: "AI and LLM features" },
  { value: "NspMZcxU7hbkQfMJswJIc", label: "Smart contract" },
  { value: "5Z_D6LRAICz0FsqqdX3KI", label: "External network" },
  { value: "loB5xow8T0JAOVeEOjM0k", label: "Not sure yet" },
];

export const sources = [
  { value: "jZohPKxBmOsRnUlo6LfQJ", label: "Search engine" },
  { value: "0b3ypM_6AaflTRLLe3-cH", label: "LinkedIn" },
  { value: "IWhXHM4Bizj1_AK-07tRT", label: "AI assistant (ChatGPT, Perplexity, Claude)" },
  { value: "YEj_IU5ImkLZLd5CCiUBJ", label: "Security Decoded newsletter" },
  { value: "ilb_4tfiHNM0tfSIZxjWi", label: "OWASP or CVE research" },
  { value: "NI_YoL7lWTghDL0AGQyBR", label: "Referral or colleague" },
  { value: "ohttf0mY3f8vUTAn0Wbao", label: "Partner or reseller" },
  { value: "Dp83O-Mkm-XbKdGOK-pgl", label: "Event or conference" },
  { value: "KA99sMvYgSOtGq9N_qYNw", label: "Other" },
];

export const companySizes = ["1 to 50", "51 to 200", "201 to 1,000", "1,001 to 5,000", "5,000+"];

export const partnerTypes = ["Reseller", "MSSP", "Both"];

export const countries =
  "Afghanistan|Albania|Algeria|Andorra|Angola|Antigua and Barbuda|Argentina|Armenia|Australia|Austria|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bermuda|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|British Virgin Islands|Brunei|Bulgaria|Burkina Faso|Burundi|Cambodia|Cameroon|Canada|Cape Verde|Cayman Islands|Central African Republic|Chad|Chile|China|Colombia|Comoros|Congo (DRC)|Congo (Republic)|Costa Rica|Côte d’Ivoire|Croatia|Cuba|Curaçao|Cyprus|Czech Republic|Denmark|Djibouti|Dominica|Dominican Republic|Ecuador|Egypt|El Salvador|Equatorial Guinea|Eritrea|Estonia|Eswatini|Ethiopia|Fiji|Finland|France|Gabon|Gambia|Georgia|Germany|Ghana|Gibraltar|Greece|Grenada|Guatemala|Guernsey|Guinea|Guinea-Bissau|Guyana|Haiti|Honduras|Hong Kong|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Isle of Man|Israel|Italy|Jamaica|Japan|Jersey|Jordan|Kazakhstan|Kenya|Kiribati|Kosovo|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Macau|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Marshall Islands|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|Netherlands|New Zealand|Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Poland|Portugal|Puerto Rico|Qatar|Romania|Russia|Rwanda|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Samoa|San Marino|São Tomé and Príncipe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Slovakia|Slovenia|Solomon Islands|Somalia|South Africa|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Sweden|Switzerland|Syria|Taiwan|Tajikistan|Tanzania|Thailand|Timor-Leste|Togo|Tonga|Trinidad and Tobago|Tunisia|Turkey|Turkmenistan|Tuvalu|Uganda|Ukraine|United Arab Emirates|United Kingdom|United States|Uruguay|Uzbekistan|Vanuatu|Vatican City|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe|Other".split("|");
