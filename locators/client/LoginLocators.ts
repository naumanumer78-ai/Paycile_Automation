export class LoginLocators {
  static readonly landingPageLoginButton = 'Login';

  // Step 1: Continue button on Paycile portal modal
  static readonly continueButton = 'Continue';

  // Step 2: Email input on Paycile External Identity (Microsoft CIAM) page
  static readonly emailInputPlaceholder = 'Email address';
  static readonly nextButton = 'Next';

  // Step 3: Password input on CIAM page
  static readonly passwordInputPlaceholder = 'Password';
  static readonly loginSubmitButton = 'Sign in';

  static readonly staySignedInNo = 'No';

  static readonly forgotPasswordButton = 'Forgot password?';

  static readonly invalidCredentialsError = "We couldn't find an account with this email address";

  static readonly errorMessage = '//p[contains(@class,"error")] | //span[contains(@class,"error")] | //div[contains(@class,"error")]';
}
