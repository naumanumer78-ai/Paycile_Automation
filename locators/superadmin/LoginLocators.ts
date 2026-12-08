export class SuperAdminLoginLocators {
  // Landing page (/login)
  static readonly signInWithMicrosoftButton = 'Sign in with Microsoft';

  // Microsoft CIAM page
  static readonly emailInputPlaceholder = 'Email address';
  static readonly nextButton = 'Next';
  static readonly passwordInputPlaceholder = 'Password';
  // Shown when External ID offers a phone sign-in request first (seen 2026-12-01).
  static readonly usePasswordInsteadLink = 'Use your password instead';
  static readonly loginSubmitButton = 'Sign in';
  static readonly staySignedInNo = 'No';
  static readonly staySignedInYes = 'Yes';

  // Shown when CIAM remembers other accounts. The picker lists one tile per remembered
  // account plus "Use another account"; the password screen for a remembered account has a
  // "Sign in with another account" link (seen 2026-10-29).
  static readonly pickAccountHeading = 'Pick an account';
  static readonly useAnotherAccount = 'Use another account';
  static readonly signInWithAnotherAccount = 'Sign in with another account';

  // App header avatar menu: shows the signed-in user's display name and email.
  static readonly userMenuButton = 'user';

  static readonly invalidCredentialsError = "We couldn't find an account with this email address";
}
