const address = 'West Tower, 2nd Floor, Nelson Mandela Square, Maude Street, Sandown, Sandton, Johannesburg, 2146, South Africa';
const phone = {label: 'Call +27 10 143 8540', href: 'tel:+27101438540'};

export const legalPages = {
  terms: {
    title: 'Terms and Conditions',
    description: 'These terms cover use of the AGRYDEV website, enquiries about programmes and events, and access to the team workspace.',
    sections: [
      {
        heading: 'Enquiries and applications',
        paragraphs: [
          'You can use this website to explore the Farmers Club, youth camps, summit and partnership opportunities. The enquiry forms prepare a draft for you to review in your own email app. Call our office if you need to confirm that an enquiry has reached us.',
          'A place, membership, sponsorship or meeting needs separate confirmation from AGRYDEV. Check the dates, eligibility and availability for the specific intake or event before you make travel arrangements or incur costs.',
        ],
      },
      {
        heading: 'Passes, fees and bookings',
        paragraphs: [
          'Check what is included in the pass you are considering. The summit lists a sponsored or free application for the Youth Founder Pass, a grower pass included for Farmers Club members, and a corporate or sponsor table available by enquiry.',
          'The website does not collect payments. Before accepting a paid booking or sponsorship, obtain the price, inclusions, payment instructions and cancellation or refund terms from AGRYDEV. The terms agreed for that booking or partnership apply to it.',
        ],
      },
      {
        heading: 'Using the website and workspace',
        paragraphs: [
          'Use your own contact details and give accurate information when making an enquiry. If you represent an organisation, make clear who you are acting for. Keep identity documents, banking details and confidential records out of enquiry drafts.',
          'The team workspace is for invited users. Use only your assigned account and permissions. Keep your invitation link, password and authenticator codes private. Sign out when you finish using a shared device.',
        ],
      },
      {
        heading: 'Content and photography',
        paragraphs: [
          'AGRYDEV and the respective creators hold rights in the website’s text, branding and images. You may share links to public pages. Before republishing material, check the applicable licence or obtain permission from the rights holder, unless the law permits your use.',
          'The photography credits identify the sources, creators and licences for the listed images. The same page identifies the generated illustrations used on the homepage.',
        ],
        links: [{label: 'View photography credits', href: '/#/photo-credits'}],
      },
      {
        heading: 'Questions and applicable law',
        paragraphs: [
          'South African law applies to these website terms. You retain the protections available under the Consumer Protection Act and other applicable laws. For a question about the website, a booking or these terms, call AGRYDEV or write to our Sandton office.',
          address + '.',
        ],
        links: [phone],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'How AGRYDEV handles your enquiries, website visits and team account information, and how to exercise your rights under South Africa’s Protection of Personal Information Act (POPIA).',
    sections: [
      {
        heading: 'Who is responsible',
        paragraphs: [
          'AGRYDEV is responsible for the personal information it uses to respond to enquiries and operate this website and its team workspace. For privacy questions, call our office and ask for the person responsible for personal information, or write to AGRYDEV at the address below.',
          address + '.',
        ],
        links: [phone],
      },
      {
        heading: 'When you make an enquiry',
        paragraphs: [
          'You can browse without completing a form. To prepare a draft, give your name. A general enquiry also needs a message, a programme enquiry needs your programme choice, and a partnership enquiry needs your organisation’s name. Extra notes for programme or partnership enquiries are optional.',
          'Typing in the form or choosing Prepare email draft keeps those details in the page. Opening the draft passes it to your email app. You decide whether to send it. If your message reaches AGRYDEV, we use your sender address and the details you chose to share to answer you and follow up on that request.',
          'If you are under 18, ask a parent or legal guardian to make the initial enquiry using their own contact details. They can ask which programmes are age-appropriate and what permission is needed before sharing information about a child.',
        ],
      },
      {
        heading: 'Website delivery and the location map',
        paragraphs: [
          'GitHub Pages hosts the public website and logs visitors’ IP addresses for security. Cloudflare provides domain services and hosts the team dashboard. These providers handle the technical information needed to deliver and protect their services, such as network addresses and request details.',
          'The contact section includes a Google Maps view of our Sandton office. When the map loads, your browser connects to Google and supplies connection information such as your IP address. This can happen even if you decline Google Analytics.',
        ],
        links: [{label: 'Google’s privacy policy', href: 'https://policies.google.com/privacy'}],
      },
      {
        heading: 'Your analytics choice',
        paragraphs: [
          'If you choose Allow analytics, Google Analytics uses cookies and receives a public page address or category, page title and technical information about the visit. We use these reports to understand which public pages people visit. Enquiry text, workspace pages and invitation links are excluded from our page-view reports.',
          'You can decline and still use the site. To change your choice, open Analytics settings in the website footer. Withdrawing consent stops future Analytics collection on that browser and clears the site’s Analytics cookies. The browser remembers your choice.',
        ],
      },
      {
        heading: 'Invited team members',
        paragraphs: [
          'When an owner invites you, they supply your email address and assign your role. AGRYDEV uses that information, your invitation status and authentication records to manage access. Supabase provides the sign-in, two-step verification and database services. Access to private enquiries is restricted to owners.',
          'The dashboard uses essential cookies and encrypted browser storage to recognise a signed-in session when you return. Use Sign out on a shared device. An owner can revoke workspace access.',
        ],
      },
      {
        heading: 'Where information is processed and kept',
        paragraphs: [
          'Our service providers may process information outside South Africa. The primary Supabase project for the workspace is in Ireland. Google, GitHub and Cloudflare operate international infrastructure. Privacy laws can differ between countries. POPIA requires a lawful basis for an overseas transfer, such as comparable protection under law or a binding agreement. You may contact us about the arrangements for your information.',
          'POPIA limits how long we may keep identifiable information. The period depends on the task, such as answering an enquiry, administering a programme or managing team access, and whether a law or another permitted reason requires the record to be kept longer. You can ask about a specific record.',
        ],
      },
      {
        heading: 'Your rights and complaints',
        paragraphs: [
          'You may ask whether we hold information about you, request access or correction, and ask for deletion where POPIA allows it. You may also object to certain processing or withdraw consent for processing that relies on it. Call or write to AGRYDEV using the details above. We may need to verify your identity before releasing or changing a record.',
          'You may lodge a POPIA complaint directly with South Africa’s Information Regulator through its eServices portal, or contact the Regulator on 010 023 5200 for assistance.',
        ],
        links: [
          {label: 'Information Regulator complaints portal', href: 'https://eservices.inforegulator.org.za/services.aspx'},
          {label: 'Information Regulator contact details', href: 'https://inforegulator.org.za/contact-us/'},
        ],
      },
    ],
  },
};
