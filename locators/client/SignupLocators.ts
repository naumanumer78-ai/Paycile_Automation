export class SignupLocators {
  static readonly emailInput = '//input[@type="email" or @name="email" or @id="email"]';
  static readonly emailInputPlaceholder = 'Email';

  static readonly propertyDropdown = '//select[@name="property"] | //div[contains(@class,"property")]//select | //*[@role="combobox"]';
  static readonly propertyDropdownLabel = 'Property';

  static readonly passwordInput = '//input[@type="password" and (@name="password" or @id="password" or @placeholder)]';
  static readonly passwordInputPlaceholder = 'Password';

  static readonly confirmPasswordInput = '//input[@type="password" and (@name="confirmPassword" or @id="confirmPassword" or contains(@placeholder,"Confirm"))]';
  static readonly confirmPasswordPlaceholder = 'Confirm Password';

  static readonly otpInput = '//input[@type="text" and (contains(@placeholder,"code") or contains(@placeholder,"OTP") or contains(@placeholder,"verification") or @name="otp" or @maxlength="6")]';
  static readonly otpPlaceholder = 'Verification Code';

  static readonly signUpButton = 'Sign Up';
  static readonly continueButton = 'Continue';
  static readonly verifyButton = 'Verify';
  static readonly submitButton = 'Submit';

  static readonly errorMessage = '//p[contains(@class,"error")] | //span[contains(@class,"error")] | //div[contains(@class,"error")]';
  static readonly successMessage = '//p[contains(@class,"success")] | //div[contains(@class,"success")]';
  static readonly invalidEmailError = 'Email not found';
  static readonly invalidOtpError = 'Invalid verification code';
  static readonly emptyFieldError = 'required';

  static readonly signupHeading = 'Sign Up';
  static readonly signupLink = 'Sign Up';
  static readonly loginLink = 'Log In';
  static readonly loginLinkText = 'Login';
}
