// Locators for the sidebar's Banking › "Lending Options" link. It isn't a portal page: it opens
// the United Capital Source loan application in a new tab. Confirmed live 2026-11-06.
export class LendingOptionsLocators {
  static readonly sidebarLinkText = 'Lending Options';
  static readonly sectionTitle = 'Banking';
  static readonly sectionLinks = ['Lending Options', 'High Yield Account'];
  static readonly href = 'https://www.unitedcapitalsource.com/bl-app-paycile/';
  static readonly target = '_blank';
  static readonly rel = 'noopener noreferrer';
}
