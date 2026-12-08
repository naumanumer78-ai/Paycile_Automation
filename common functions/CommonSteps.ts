import { Page } from 'playwright';
import { expect } from '@playwright/test';
import config from '../config.ts';

export class CommonSteps {
  protected page: Page;
  protected readonly timeout_large: number = 75000;
  protected readonly timeout_small: number = 60000;

  constructor(page: Page) {
    this.page = page;
  }

  async navigateTo(url: string) {
    try {
      console.log(`[${new Date().toISOString()}] Navigating to ${url}`);
      await this.page.goto(url, { timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error navigating to ${url}:`, error);
      throw error;
    }
  }


  async waitingForURL(expectedUrl: string) {
    try {
      console.log(`[${new Date().toISOString()}] Waiting for URL: ${expectedUrl}`);
      await this.page.waitForURL(expectedUrl, { timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for URL ${expectedUrl}:`, error);
      throw error;
    }
  }

  async waitForButton(buttonName: string) {
    try {
      console.log(`Waiting for button: ${buttonName}`);
      await this.page.getByRole('button', { name: buttonName }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for button ${buttonName}:`, error);
      throw error;
    }
  }

  async waitForButtonByRow(buttonName: string) {
    try {
      console.log(`Waiting for button: ${buttonName} by row`);
      await this.page.getByRole('row', { name: buttonName }).getByRole('button').waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for button by row ${buttonName}:`, error);
      throw error;
    }
  }

  async clickOnButtonByRow(buttonName: string) {
    try {
      console.log(`Clicking on button: ${buttonName} by row`);
      await this.page.getByRole('row', { name: buttonName }).getByRole('button').click();
    } catch (error) {
      console.error(`Error clicking on button ${buttonName}:by row`, error);
      throw error;
    }
  }

  async clickOnButton(buttonName: string) {
    try {
      console.log(`Clicking on button: ${buttonName}`);
      await this.page.getByRole('button', { name: buttonName }).click();
    } catch (error) {
      console.error(`Error clicking on button ${buttonName}:`, error);
      throw error;
    }
  }

  async waitForButtonstrict(buttonName: string) {
    try {
      console.log(`Waiting for button: ${buttonName}`);
      await this.page.getByRole('button', { name: buttonName, exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for button ${buttonName}:`, error);
      throw error;
    }
  }

  async clickOnButtonstrict(buttonName: string) {
    try {
      console.log(`Clicking on button: ${buttonName}`);
      await this.page.getByRole('button', { name: buttonName, exact: true }).click();
    } catch (error) {
      console.error(`Error clicking on button ${buttonName}:`, error);
      throw error;
    }
  }

  async waitForPlaceholder(placeHolderName: string) {
    try {
      console.log(`Waiting for placeholder: ${placeHolderName}`);
      await this.page.getByPlaceholder(placeHolderName).waitFor({ state: 'visible', timeout: this.timeout_small });
    } catch (error) {
      console.error(`Error waiting for placeholder ${placeHolderName}:`, error);
      throw error;
    }
  }

  async fillingPlaceholder(placeHolderName: string, expectedName: string) {
    try {
      console.log(`Filling placeholder: ${placeHolderName} with ${expectedName}`);
      await this.page.getByPlaceholder(placeHolderName).fill(expectedName);
    } catch (error) {
      console.error(`Error filling placeholder ${placeHolderName} with ${expectedName}:`, error);
      throw error;
    }
  }

  async waitForLinkButtonstrict(buttonName: string) {
    try {
      console.log(`Waiting for link button: ${buttonName}`);
      await this.page.getByRole('link', { name: buttonName, exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for link button ${buttonName}:`, error);
      throw error;
    }
  }

  async waitForLinkButton(buttonName: string) {
    try {
      console.log(`Waiting for link button: ${buttonName}`);
      await this.page.getByRole('link', { name: buttonName }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for link button ${buttonName}:`, error);
      throw error;
    }
  }

  async clickOnLinkButton(buttonName: string) {
    try {
      console.log(`Clicking on link button: ${buttonName}`);
      await this.page.getByRole('link', { name: buttonName }).click();
    } catch (error) {
      console.error(`Error clicking on link button ${buttonName}:`, error);
      throw error;
    }
  }

  async clickOnLinkButtonstrict(buttonName: string) {
    try {
      console.log(`Clicking on link button: ${buttonName}`);
      await this.page.getByRole('link', { name: buttonName, exact: true }).click();
    } catch (error) {
      console.error(`Error Clicking on link button ${buttonName}:`, error);
      throw error;
    }
  }

  async waitForLocator(locatorName: string) {
    try {
      console.log(`Waiting for locator:${locatorName}`);
      await this.page.locator(locatorName,).waitFor({ state: 'visible', timeout: this.timeout_small });
    } catch (error) {
      console.error(`Error waiting for locator`, error);
      throw error;
    }
  }
  async changeStatusToApprovedIfValid() {
    const validLocator = '//span[normalize-space(text())="Valid"]';
    const approvedLocator = '//div[normalize-space(text())="Approved"]';

    // Check if "Valid" status is visible
    const isValidVisible = await this.page.locator(validLocator).isVisible();

    if (isValidVisible) {
      await this.waitForLocator(validLocator);
      await this.hoverOverElement(validLocator);
      await this.clickOnLocator(validLocator);
      await this.waitForTime(5000)
      await this.waitForLocator(approvedLocator);
      await this.clickOnLocator(approvedLocator);
      const isApprovedVisible = await this.page.locator(approvedLocator).isVisible();

      if (isApprovedVisible) {
        await this.clickOnLocator(approvedLocator);
        await this.waitForTime(3000);
      } else {
        console.log('"Approved" option not visible.');
      }
    } else {
      console.log('"Valid" status not found.');
    }
  }

  async waitForLocatorFirstElement(locatorName: string) {
    try {
      console.log(`Waiting for locator by first element:${locatorName}`);
      await this.page.locator(locatorName,).first().waitFor({ state: 'visible', timeout: this.timeout_small });
    } catch (error) {
      console.error(`Error in Waiting for locator by first element`, error);
      throw error;
    }
  }

  async generateUniqueEmailforSignUp(record: string): Promise<string> {
    const randomNumbers = Math.floor(100000 + Math.random() * 900000);
    if (record === 'contact') {
      return `Test+stafona+automation${randomNumbers}@dragnettech.com`;
    } else if (record === 'company') {
      return `exportedcompany${randomNumbers}.com`;
    }
    throw new Error("Invalid record type");
  }
  async checkCreatedTextWithRefresh() {
    const maxTries = 10;
    const createdTextLocator = ConnectorSalesForceLocators.exportDoneButtonLocator;
    const refreshButtonLocator = ConnectorSalesForceLocators.refreshButtonLocator;

    for (let count = 1; count <= maxTries; count++) {
      console.log('Attempt ${count}: Checking if Created text is visible...');

      const isCreatedVisible = await this.page.isVisible(createdTextLocator);

      await this.waitForTime(2000);
      if (isCreatedVisible) {
        console.log("Created' text is visible. Test passed.");
        return;
      }

      if (count < maxTries) {
        console.log('Created text not visible. Clicking refresh button and retrying in 30 seconds.');
        await this.page.click(refreshButtonLocator);
        await this.page.waitForTimeout(1000);
      }

      await this.waitForTime(30000);
    }
    throw new Error("'Created' text was not visible after 7 refresh attempts. Test failed.");
  }
  async deactivateIfActive(locator: string) {
    await this.waitForTime(5000);
    const activeIcon = this.page.locator(locator);

    if (await activeIcon.isVisible()) {
      console.log('Active icon is visible. Deactivating...');
      await activeIcon.click();
    } else {
      console.log('Already inactive.');
    }
  }
  async activateIfInactive(locator: string) {
    await this.waitForTime(5000);

    const inactiveIcon = this.page.locator(locator);

    if (await inactiveIcon.isVisible()) {
      console.log('Inactive icon is visible. Activating...');
      await inactiveIcon.click(); // or click the appropriate toggle control
    } else {
      console.log('Already active.');
    }
  }
  async clickOnLocator(locatorName: string) {
    try {
      console.log(`Clicking on locator:${locatorName}`);
      await this.page.locator(locatorName).click();
    } catch (error) {
      console.error(`Error in clicking on locator`, error);
      throw error;
    }
  }
  async waitForTextbox(name: string) {
    try {
      console.log(`Waiting for textbox with name: ${name}`);
      await this.page.getByRole('textbox', { name }).waitFor({ state: 'visible', timeout: this.timeout_small });
    } catch (error) {
      console.error(`Error waiting for textbox with name: ${name}`, error);
      throw error;
    }
  }

  async fillTextbox(name: string, value: string) {
    try {
      console.log(`Filling textbox with name: ${name} with value: ${value}`);
      await this.page.getByRole('textbox', { name }).fill(value);
    } catch (error) {
      console.error(`Error filling textbox with name: ${name}`, error);
      throw error;
    }
  }

  async clickTextbox(name: string) {
    try {
      console.log(`Clicking textbox with name: ${name}`);
      await this.page.getByRole('textbox', { name }).click();
    } catch (error) {
      console.error(`Error clicking textbox with name: ${name}`, error);
      throw error;
    }
  }
  async clickOnText(text: string) {
    try {
      console.log(`Clicking on text: ${text}`);
      await this.page.getByText(text, { exact: true }).click();
    } catch (error) {
      console.error(`Error in clicking on text: "${text}"`, error);
      throw error;
    }
  }
  async clickOnLocatorFirstElement(locatorName: string) {
    try {
      console.log(`Clicking on locator by first element:${locatorName}`);
      await this.page.locator(locatorName).first().click();
    } catch (error) {
      console.error(`Error in clicking locator by first element`, error);
      throw error;
    }
  }

  async selectingDropdownValue(locatorName: string, value: string) {
    try {
      console.log(`Selecting value :${value} from dropdown:${locatorName}`);
      await this.page.locator(locatorName).selectOption(value);
    } catch (error) {
      console.error(`Error Selecting value ${value}:`, error);
      throw error;
    }
  }

  async selectingDropdownValuebyLabel(locatorName: string, value: string) {
    try {
      console.log(`Selecting value :${value} from dropdown:${locatorName}`);
      await this.page.getByLabel(locatorName).selectOption(value);
    } catch (error) {
      console.error(`Error Selecting value ${value}:`, error);
      throw error;
    }
  }

  async uploadFile(locatorName: string, fileName: string) {
    try {
      console.log(`Uploading file : ${fileName}`);
      await this.page.setInputFiles(locatorName, fileName);
    } catch (error) {
      console.error(`Error Waiting for Choose File Text Box`, error);
      throw error;
    }
  }

  async waitForHeading(headingName: string) {
    try {
      console.log(`Waiting for Heading: ${headingName}`);
      await this.page.getByRole('heading', { name: headingName }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`ErrorWaiting for Heading ${headingName}:`, error);
      throw error;
    }
  }

  async clickOnSelectFileButton() {
    try {
      console.log('Click On Select File Button');
      await this.page.locator('section').filter({ hasText: /^SelectImport from FileImport new or updated records from a CSV file\.$/ }).getByRole('link').click();
    } catch (error) {
      console.error('Error clicking on Select File button', error);
      throw error;
    }
  }

  async waitForTextStrict(textName: string) {
    try {
      console.log(`Waiting for Text strict: ${textName}`);
      await this.page.getByText(textName, { exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error Waiting for Text strict ${textName}:`, error);
      throw error;
    }
  }
  async waitForText(text: string) {
    try {
      console.log(`Waiting for text: ${text}`);
      await this.page.getByText(text).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for text "${text}":`, error);
      throw error;
    }
  }
  async clickOnTextStrict(textName: string) {
    try {
      console.log(`Clicking on Text strict: ${textName}`);
      await this.page.getByText(textName, { exact: true }).click();
    } catch (error) {
      console.error(`Error Clicking on Text strict ${textName}:`, error);
      throw error;
    }
  }

  async waitingForEmailDomainPlaceholder(emailDomain: string) {
    try {
      console.log(`Waiting for Email Domain Placeholder: ${emailDomain}`);
      await this.page.getByRole('cell', { name: emailDomain, exact: true }).getByPlaceholder('Search...').waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for  Email Domain Placeholder ${emailDomain}:`, error);
      throw error;
    }
  }

  async fillingEmailDomainPlaceholder(emailDomain: string, expectedName: string) {
    try {
      console.log(`Filling Email Domain Placeholder: ${emailDomain} with ${expectedName}`);
      await this.page.getByRole('cell', { name: emailDomain, exact: true }).getByPlaceholder('Search...').fill(expectedName);
    } catch (error) {
      console.error(`Error Filling Email Domain Placeholder ${emailDomain}:`, error);
      throw error;
    }
  }

  async waitingForCellHavingTextforVerification(text: string) {
    try {
      console.log(`Waiting for text in row: ${text}`);
      await this.page.getByRole('cell', { name: text }).first().waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error Waiting for text in row ${text}:`, error);
      throw error;
    }
  }

  async waitForTitle(titleName: string) {
    try {
      console.log(`Waiting for Title: ${titleName}`);
      await this.page.getByTitle(titleName, { exact: true }).waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error Waiting for Title ${titleName}:`, error);
      throw error;
    }
  }

  async clickOnTitle(titleName: string) {
    try {
      console.log(`Clicking On Title: ${titleName}`);
      await this.page.getByTitle(titleName, { exact: true }).click();
    } catch (error) {
      console.error(`Error Clicking On Title ${titleName}:`, error);
      throw error;
    }
  }

  async fillingLocator(locatorName: string, expectedValue: string) {
    try {
      console.log(`Filling locator: ${locatorName} with value: ${expectedValue}:`);
      await this.page.locator(locatorName).fill(expectedValue);
    } catch (error) {
      console.error(`Error in Filling locator: ${locatorName}: with value:${expectedValue}`, error);
      throw error;
    }
  }

  async getNextDayDate(): Promise<string> {
    const currentDate = new Date();
    currentDate.setDate(currentDate.getDate() + 1);
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    const day = String(currentDate.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async hoverOverElement(selector: string) {
    try {
      console.log(`Hovering over element: ${selector}`);
      const element = await this.page.$(selector);
      if (element) {
        await element.hover({ timeout: this.timeout_large });
      } else {
        throw new Error(`Element not found: ${selector}`);
      }
    } catch (error) {
      console.error(`Error hovering over element ${selector}:`, error);
      throw error;
    }
  }

  async waitForElementByTextWithin(selector: string, textName: string) {
    try {
      console.log(`Waiting for text: '${textName}' within element: '${selector}'`);
      const element = this.page.locator(selector).getByText(textName, { exact: true });
      await element.waitFor({ state: 'visible', timeout: this.timeout_large });
    } catch (error) {
      console.error(`Error waiting for text '${textName}' within element '${selector}':`, error);
      throw error;
    }
  }

  async clickElementByTextWithin(selector: string, textName: string) {
    try {
      console.log(`Clicking text: '${textName}' within element: '${selector}'`);
      const element = this.page.locator(selector).getByText(textName, { exact: true });
      await element.waitFor({ state: 'visible', timeout: this.timeout_large });
      await element.click();
    } catch (error) {
      console.error(`Error clicking text '${textName}' within element '${selector}':`, error);
      throw error;
    }
  }

  private dialogHandled = false;

  async handleAndAcceptDialog(triggerSelector: string) {
    if (!this.dialogHandled) {
      this.page.on('dialog', async (dialog) => {
        try {
          console.log(`Dialog message: ${dialog.message()}`);
          await dialog.accept(); // Automatically accepts the dialog
          console.log('Dialog accepted');
        } catch (error) {
          console.error('Error accepting dialog:', error);
          throw error;
        }
      });
      this.dialogHandled = true;
    }

    try {
      console.log(`Clicking on element: '${triggerSelector}' to trigger dialog`);
      await this.page.click(triggerSelector);
    } catch (error) {
      console.error(`Error clicking element '${triggerSelector}':`, error);
      throw error;
    }
  }

  async fillingLocatorbyGettingRoleTextboxandPressingEnter(locatorName: string, expectedValue: string) {
    try {
      console.log(`Filling locator by Getting Role Textbox: ${locatorName} with value: ${expectedValue}`);
      await this.page.locator(locatorName).getByRole('textbox').fill(expectedValue);
      await this.page.locator(locatorName).getByRole('textbox').press('Enter');
    } catch (error) {
      console.error(`Error in filling locator: ${locatorName} with value: ${expectedValue}`, error);
      throw error;
    }
  }

  async waitForElementToBeVisibleinCell(name: string, exact: boolean = true) {
    try {
      console.log(`Waiting for element with role: cell, name: ${name}, exact: ${exact} to be visible.`);
      await this.page.getByRole('cell', { name: name, exact: exact }).waitFor({ state: 'visible', timeout: this.timeout_large });
      console.log(`Element with role: cell, name: ${name}, exact: ${exact} is visible.`);
    } catch (error) {
      console.error(`Error waiting for element with role: cell, name: ${name}, exact: ${exact} to be visible.`, error);
      throw error;
    }
  }

  async waitForTime(number: number) {
    console.log(`Waiting for ${number} Milli Second`);
    await this.page.waitForTimeout(number);
  }

  async waitForLocatorByRole() {
    try {
      console.log('waiting For spinbutton');
      await this.page.getByRole('spinbutton');
    } catch (error) {
      console.error('Error in waiting For spinbutton', error);
      throw error;
    }
  }

  async waitForLocatorBySpan(locatorName: string) {
    try {
      console.log('waiting For Locator By Span');
      await this.page.locator('span').filter({ hasText: locatorName }).waitFor({ state: 'visible', timeout: this.timeout_small })
    } catch (error) {
      console.error('Error in aiting For Locator By Span', error);
      throw error;
    }
  }

  async clickonLocatorBySpan(locatorName: string) {
    try {
      console.log('waiting For Locator By Span');
      await this.page.locator('span').filter({ hasText: locatorName }).click();
    } catch (error) {
      console.error('Error in aiting For Locator By Span', error);
      throw error;
    }
  }

  async fillingLocatorByRole(expectedValue: string) {
    try {
      console.log('waiting For spinbutton');
      await this.page.getByRole('spinbutton').fill(expectedValue);
      await this.page.getByRole('spinbutton').click();
    } catch (error) {
      console.error('Error in waiting For spinbutton', error);
      throw error;
    }
  }

  async waitforLabel(labelName: string) {
    try {
      console.log('waiting For label name');
      await this.page.getByLabel(labelName).waitFor({ state: 'visible', timeout: this.timeout_small });
    } catch (error) {
      console.error('waiting For label name', error);
      throw error;
    }
  }

  async fillingLabel(labelName: string, expectedValue: string) {
    try {
      console.log('filling label name');
      await this.page.getByLabel(labelName).fill(expectedValue);
    } catch (error) {
      console.error('Error in filling label name', error);
      throw error;
    }
  }

  async checkLabel(labelName: string) {
    try {
      console.log('checking label name');
      await this.page.getByLabel(labelName).check();
    } catch (error) {
      console.error('Error in checking label', error);
      throw error;
    }
  }

  async checkLocatorAbsence(locatorName: string) {
    try {
      console.log(`Checking for locator: ${locatorName}`);
      const locator = this.page.locator(locatorName);
      const isVisible = await locator.isVisible({ timeout: 10000 });

      if (!isVisible) {
        console.log(`Locator ${locatorName} is not present. Test will pass.`);
      } else {
        throw new Error(`Locator ${locatorName} is present, but it should not be.`);
      }
    } catch (error) {
      console.error(`Error checking locator: ${locatorName}`, error);
      throw error;
    }
  }

  async scrollTableToBottom(tableLocator: string): Promise<void> {
    try {
      console.log(`Scrolling the table to the bottom`);
      await this.page.evaluate((locator) => {
        const table = document.querySelector(locator);
        if (table) {
          table.scrollTop = table.scrollHeight; // Scroll to the bottom
        } else {
          throw new Error(`Table with locator "${locator}" not found`);
        }
      }, tableLocator);
    } catch (error) {
      console.error(`Error while scrolling the table`, error);
      throw error;
    }
  }
  // Function to disable button if it's currently Enabled
  async disableButtonIfEnabled(buttonLocator: string): Promise<void> {
    try {
      await this.waitForTime(2000);
      console.log(`Checking if button is "Enabled" to disable it...`);

      const button = this.page.locator(buttonLocator);
      const buttonText = await button.innerText();

      if (buttonText.trim() === "Enabled") {
        await button.click();
        console.log(`Button "${buttonLocator}" was Enabled. Clicked to disable it.`);
      } else {
        console.log(`Button "${buttonLocator}" is already Disabled. No action needed.`);
      }
    } catch (error) {
      console.error(`Error while disabling button:`, error);
      throw error;
    }
  }

  // Function to enable button if it's currently Disabled
  async enableButtonIfDisabled(buttonLocator: string): Promise<void> {
    try {
      await this.waitForTime(2000);
      console.log(`Checking if button is "Disabled" to enable it...`);

      const button = this.page.locator(buttonLocator);
      const buttonText = await button.innerText();

      if (buttonText.trim() === "Disabled") {
        await button.click();
        console.log(`Button "${buttonLocator}" was Disabled. Clicked to enable it.`);
      } else {
        console.log(`Button "${buttonLocator}" is already Enabled. No action needed.`);
      }
    } catch (error) {
      console.error(`Error while enabling button:`, error);
      throw error;
    }
  }
  async checkCreatedexportWithRefreshconnector(): Promise<void> {
    const maxTries = 10;
    const createdTextLocator = DynamicLocator.successStatusXPath;
    const refreshButtonexportLocator = DynamicLocator.exportrefreshLocator;

    // ✅ Initial wait and refresh
    console.log("🔄 Waiting 10 seconds before first refresh...");
    await this.waitForTime(10000);
    await this.page.click(refreshButtonexportLocator);
    console.log("🔁 Initial refresh clicked. Starting job status check...");

    for (let count = 1; count <= maxTries; count++) {
      console.log(`Attempt ${count}: Checking if 'Success' text is visible...)`);

      const isCreatedVisible = await this.page.isVisible(createdTextLocator);

      await this.waitForTime(2000);

      if (isCreatedVisible) {
        console.log("'Success' text is visible. ✅ Test passed.");
        return;
      }

      if (count < maxTries) {
        console.log("'Success' text not visible. 🔄 Clicking refresh and retrying after 30 seconds...");
        await this.page.click(refreshButtonexportLocator);
        await this.page.waitForTimeout(1000);
      }

      await this.waitForTime(30000);
    }

    throw new Error("'Success' text was not visible after 10 refresh attempts. ❌ Test failed.");
  }

  async checkTheCheckboxIfNotChecked(checkboxLocator: string): Promise<void> {
    try {
      await this.waitForTime(5000);
      console.log(`Checking the checkbox if not already checked...`);

      // Locate the checkbox
      const checkbox = this.page.locator(checkboxLocator);

      // Check if the checkbox is already checked
      const isChecked = await checkbox.getAttribute('checked');

      if (isChecked) {
        console.log(`Checkbox with locator "${checkboxLocator}" is already checked. No action needed.`);
      } else {
        // Check the checkbox if it's not already checked
        await checkbox.check();
        console.log(`Checkbox with locator "${checkboxLocator}" was unchecked. Now it is checked.`);
      }
    } catch (error) {
      console.error(`Error while interacting with the checkbox:`, error);
      throw error; // Exit the process in case of error
    }
  }
  async verifyTaxIsZero(taxLocator: string): Promise<void> {
    try {
      await this.waitForTime(3000); // Optional wait if needed
      console.log(`Verifying that tax value is $0.00...`);

      const taxElement = this.page.locator(taxLocator);
      const taxText = await taxElement.textContent();

      if (taxText && taxText.trim() === '$0.00') {
        console.log(`✅ Tax value is correctly displayed as $0.00.`);
      } else {
        console.error(`❌ Tax value is incorrect. Expected "$0.00", but got "${taxText?.trim()}"`);
        throw error; // Exit the process with failure
      }
    } catch (error) {
      console.error(`Error while verifying tax value:`, error);
      throw error; // Exit the process in case of error
    }
  }





  async compareLocators(firstLocator: string, secondLocator: string) {
    try {
      // Get the first text based on the provided first locator
      const firstText = await this.page.locator(firstLocator).textContent();

      // Get the second text based on the provided second locator
      const secondText = await this.page.locator(secondLocator).textContent();

      // Ensure both texts are not null or undefined and trim extra spaces
      expect(firstText?.trim()).toBe(secondText?.trim());

      console.log('Text comparison successful!');
    } catch (error) {
      console.error('Error during text comparison:', error);
      throw error; // Exit the process with a non-zero code to indicate failure
    }
  }

  async deleteEmailAddresses() {
    await this.navigateTo(config.url + '/Account/App/#/TestingTools');
    await this.waitForPlaceholder('john@doe.com')
    await this.fillingPlaceholder('john@doe.com', 'test+stafona+haseeb@dragnettech.com')
    await this.waitForTime(10000);
    await this.waitForButton('Delete All Contacts and Emails ');
    await this.clickOnButton('Delete All Contacts and Emails ');
    await this.waitForTime(10000);
  }

  async deleteCustomfield() {
    await this.navigateTo(config.url + '/Account/App/#/Fields/');
    await this.waitForTime(10000);

    const rows = await this.page.$$('tr.c-table-dynamic__row');

    if (rows.length === 0) {
      console.log('✅ No custom fields found — skipping deletion.');
      return; // No rows found, test passes and moves on
    }

    for (let i = 0; i < rows.length; i++) {
      const fieldLinkXPath = `(//tr[@class="c-table-dynamic__row  "]//td[contains(@class, "c-table-dynamic__item") and contains(@class, "--sticky") and contains(@style, "left: 44px")]//a)[1]`;

      await this.waitForLocator(fieldLinkXPath);
      await this.clickOnLocator(fieldLinkXPath);

      const pencilIconXPath = `(//i[contains(@class,"fa fa-pencil")])[1]`;
      await this.waitForLocator(pencilIconXPath);
      await this.clickOnLocator(pencilIconXPath);

      await this.waitForButton(CommonLocators.deleteLocator);
      await this.clickOnButton(CommonLocators.deleteLocator);

      await this.handleAndAcceptDialog('//button[contains(@class,"c-btn --delete")]');
      await this.waitForTime(3000);
    }

    const remainingRows = await this.page.$$('tr.c-table-dynamic__row');
    expect(remainingRows.length).toBe(0);
  }



  async createContactManuallyInContactGrid(email1: string, email2: string, email3: string) {
    await this.waitForLinkButtonstrict(CommonLocators.contactsLinkLocator);
    await this.clickOnLinkButtonstrict(CommonLocators.contactsLinkLocator);
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.clickOnLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.waitForLocator(ContactLocators.emailInputLocator);
    await this.fillingLocator(ContactLocators.emailInputLocator, email1);
    await this.waitForLocator(ContactLocators.firstNameInputLocator);
    await this.fillingLocator(ContactLocators.firstNameInputLocator, 'Custom');
    await this.waitForLocator(ContactLocators.lastNameInputLocator);
    await this.fillingLocator(ContactLocators.lastNameInputLocator, 'Contact1');
    await this.waitForLocator(ContactLocators.titleInputLocator);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(ContactLocators.viewContactButtonLocator);
    await this.clickOnButton(ContactLocators.viewContactButtonLocator);
    await this.waitForLocator('//p[normalize-space(text())="customcontact1@test.com"]');
    await this.waitForTime(2000)
    await this.waitForLocator("(//i[contains(@class,'c-modal__exit-icon')])[3]");
    await this.clickOnLocator("(//i[contains(@class,'c-modal__exit-icon')])[3]");
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.clickOnLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.waitForLocator(ContactLocators.emailInputLocator);
    await this.fillingLocator(ContactLocators.emailInputLocator, email2);
    await this.waitForLocator(ContactLocators.firstNameInputLocator);
    await this.fillingLocator(ContactLocators.firstNameInputLocator, 'Custom');
    await this.waitForLocator(ContactLocators.lastNameInputLocator);
    await this.fillingLocator(ContactLocators.lastNameInputLocator, 'Contact2');
    await this.waitForLocator(ContactLocators.titleInputLocator);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(ContactLocators.viewContactButtonLocator);
    await this.clickOnButton(ContactLocators.viewContactButtonLocator);
    await this.waitForLocator('//p[normalize-space(text())="customcontact2@test.com"]');
    await this.waitForTime(2000)
    await this.waitForLocator("(//i[contains(@class,'c-modal__exit-icon')])[3]");
    await this.clickOnLocator("(//i[contains(@class,'c-modal__exit-icon')])[3]");
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.clickOnLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.waitForLocator(ContactLocators.emailInputLocator);
    await this.fillingLocator(ContactLocators.emailInputLocator, email3);
    await this.waitForLocator(ContactLocators.firstNameInputLocator);
    await this.fillingLocator(ContactLocators.firstNameInputLocator, 'Custom');
    await this.waitForLocator(ContactLocators.lastNameInputLocator);
    await this.fillingLocator(ContactLocators.lastNameInputLocator, 'Contact3');
    await this.waitForLocator(ContactLocators.titleInputLocator);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(ContactLocators.viewContactButtonLocator);
    await this.clickOnButton(ContactLocators.viewContactButtonLocator);
    await this.waitForLocator('//p[normalize-space(text())="customcontact3@test.com"]');
    await this.waitForTime(2000)
    await this.waitForLocator("(//i[contains(@class,'c-modal__exit-icon')])[3]");
    await this.clickOnLocator("(//i[contains(@class,'c-modal__exit-icon')])[3]");
  }

  async createCompaniesManuallyInCompanyGrid(email1: string, email2: string, email3: string) {
    await this.waitForLinkButtonstrict(CommonLocators.companiesLinkLocator);
    await this.clickOnLinkButtonstrict(CommonLocators.companiesLinkLocator);
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.clickOnLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.waitForHeading(CompaniesLocators.addNewCompanyLocator);
    await this.waitForLocator('//label[normalize-space(text())="Company Domain"]/following::input');
    await this.fillingLocator('//label[normalize-space(text())="Company Domain"]/following::input', email1);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.clickOnButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.waitForLocator(`//p[normalize-space(text())="${email1}"]`);
    await this.waitForLocator(CompaniesLocators.modalExitButtonLocator);
    await this.clickOnLocator(CompaniesLocators.modalExitButtonLocator);
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForHeading(CompaniesLocators.addNewCompanyLocator);
    await this.waitForLocator('//label[normalize-space(text())="Company Domain"]/following::input');
    await this.fillingLocator('//label[normalize-space(text())="Company Domain"]/following::input', email2);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.clickOnButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.waitForLocator(`//p[normalize-space(text())="${email2}"]`);
    await this.waitForLocator(CompaniesLocators.modalExitButtonLocator);
    await this.clickOnLocator(CompaniesLocators.modalExitButtonLocator);
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForHeading(CompaniesLocators.addNewCompanyLocator);
    await this.waitForLocator('//label[normalize-space(text())="Company Domain"]/following::input');
    await this.fillingLocator('//label[normalize-space(text())="Company Domain"]/following::input', email3);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.clickOnButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.waitForLocator(`//p[normalize-space(text())="${email3}"]`);
    await this.waitForLocator(CompaniesLocators.modalExitButtonLocator);
    await this.clickOnLocator(CompaniesLocators.modalExitButtonLocator);
  }
  async createCompanyManuallyInCompanyGrid(email1: string) {
    await this.waitForLinkButtonstrict(CommonLocators.companiesLinkLocator);
    await this.clickOnLinkButtonstrict(CommonLocators.companiesLinkLocator);
    await this.waitForLocator(CommonLocators.plusButtonLocator);
    await this.clickOnLocator(CommonLocators.plusButtonLocator);
    await this.waitForLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.clickOnLocator("(//button[@class='c-btn --secondary u-m-r-2 u-m-t-0'])[1]")
    await this.waitForHeading(CompaniesLocators.addNewCompanyLocator);
    await this.waitForLocator('//label[normalize-space(text())="Company Domain"]/following::input');
    await this.fillingLocator('//label[normalize-space(text())="Company Domain"]/following::input', email1);
    await this.waitForButton(CommonLocators.saveLocator);
    await this.clickOnButton(CommonLocators.saveLocator);
    await this.waitForButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.clickOnButton(CompaniesLocators.viewCompanyButtonLocator);
    await this.waitForLocator(`//p[normalize-space(text())="${email1}"]`);
    await this.waitForLocator(CompaniesLocators.modalExitButtonLocator);
    await this.clickOnLocator(CompaniesLocators.modalExitButtonLocator);

  }
  // async createfiveCompanyManuallyInCompanyGrid() {
  //   for (let i = 1; i <= 5; i++) {
  //     const email1 = await this.generateUniqueEmail('company');

  //     await this.waitForLinkButtonstrict(CommonLocators.companiesLinkLocator);
  //     await this.clickOnLinkButtonstrict(CommonLocators.companiesLinkLocator);
  //     await this.waitForLocator(CommonLocators.plusButtonLocator);
  //     await this.clickOnLocator(CommonLocators.plusButtonLocator);
  //     await this.waitForHeading(CompaniesLocators.addNewCompanyLocator);
  //     await this.waitForLocator('//label[normalize-space(text())="Company Domain"]/following::input');
  //     await this.fillingLocator('//label[normalize-space(text())="Company Domain"]/following::input', email1);
  //     await this.waitForButton(CommonLocators.saveLocator);
  //     await this.clickOnButton(CommonLocators.saveLocator);
  //     await this.waitForButton(CompaniesLocators.viewCompanyButtonLocator);
  //     await this.clickOnButton(CompaniesLocators.viewCompanyButtonLocator);
  //     await this.waitForLocator(`//p[normalize-space(text())="${email1}"]`);
  //     await this.waitForLocator(CompaniesLocators.modalExitButtonLocator);
  //     await this.clickOnLocator(CompaniesLocators.modalExitButtonLocator);
  //   }
  // }
  async createFiveCompanies(): Promise<string[]> {
    const createdEmails: string[] = [];

    await this.waitForLinkButtonstrict(CommonLocators.companiesLinkLocator);
    await this.clickOnLinkButtonstrict(CommonLocators.companiesLinkLocator);

    for (let i = 0; i < 5; i++) {
      const email: string = await this.generateUniqueEmail('company');
      createdEmails.push(email);

      await this.waitForLocator(CommonLocators.plusButtonLocator);
      await this.clickOnLocator(CommonLocators.plusButtonLocator);

      await this.waitForHeading(CompaniesLocators.addNewCompanyLocator);
      const domainInputXPath = '//label[normalize-space(text())="Company Domain"]/following::input';
      await this.waitForLocator(domainInputXPath);
      await this.fillingLocator(domainInputXPath, email);

      await this.waitForButton(CommonLocators.saveLocator);
      await this.clickOnButton(CommonLocators.saveLocator);

      await this.waitForButton(CompaniesLocators.viewCompanyButtonLocator);
      await this.clickOnButton(CompaniesLocators.viewCompanyButtonLocator);

      await this.waitForLocator(`//p[normalize-space(text())="${email}"]`);
      await this.waitForLocator(CompaniesLocators.modalExitButtonLocator);
      await this.clickOnLocator(CompaniesLocators.modalExitButtonLocator);
    }

    return createdEmails;
  }

  async selectCreatedCompanies(companyEmails: string[]): Promise<void> {

    for (const email of companyEmails) {
      const checkboxXPath = `//tr[.//a[normalize-space(text())="${email}"]]//input[@type="checkbox"]`;
      await this.waitForTime(2000)

      await this.waitForLocator(checkboxXPath);
      await this.waitForTime(2000)
      await this.clickOnLocator(checkboxXPath);

    }
  }
  // async changingmatchtypeautoapprovedblocked(companyEmails) {
  //   await this.waitForLocator(CommonLocators.allValidCompaniesLocator)
  //   await this.clickOnLocator(CommonLocators.allValidCompaniesLocator);
  //   await this.waitForLocator("(//span[normalize-space()='Company CRM Details'])[1]")
  //   await this.clickOnLocator("(//span[normalize-space()='Company CRM Details'])[1]");
  //   await this.selectCreatedCompanies(companyEmails)
  //    await this.waitForLocator(CommonLocators.updatebuttonLocator);
  //     await this.clickOnLocator(CommonLocators.updatebuttonLocator);
  //     await this.waitForLocator(CommonLocators.UpdateCRMCompanyMatches);
  //     await this.clickOnLocator(CommonLocators.UpdateCRMCompanyMatches);
  //     await this.waitForLocator(CommonLocators.SelectBlockedLocator);
  //     await this.clickOnLocator(CommonLocators.SelectBlockedLocator);
  //     await this.waitForTime(15000)
  //     await this.waitForLocator("(//p[normalize-space()='Success'])[1]")
  //     await this.waitForLocator("(//button[normalize-space()='Close'])[1]");
  //     await this.clickOnLocator("(//button[normalize-space()='Close'])[1]");
  //     await this.waitForLocator(CommonLocators.updatebuttonLocator);
  //     await this.clickOnLocator(CommonLocators.updatebuttonLocator);
  //     await this.waitForLocator(CommonLocators.UpdateCRMCompanyMatches);
  //     await this.clickOnLocator(CommonLocators.UpdateCRMCompanyMatches);
  //     await this.waitForLocator(CommonLocators.SelectAutoLocator);
  //     await this.clickOnLocator(CommonLocators.SelectAutoLocator);
  //     await this.waitForTime(15000)
  //     await this.waitForLocator("(//p[normalize-space()='Success'])[1]")
  //     await this.waitForLocator("(//button[normalize-space()='Close'])[1]");
  //     await this.clickOnLocator("(//button[normalize-space()='Close'])[1]");
  //     // await this.waitForLocator(CommonLocators.updatebuttonLocator);
  //     // await this.clickOnLocator(CommonLocators.updatebuttonLocator);
  //     // await this.waitForLocator(CommonLocators.UpdateCRMCompanyMatches);
  //     // await this.clickOnLocator(CommonLocators.UpdateCRMCompanyMatches);
  //     // await this.waitForLocator(CommonLocators.SelectApprovedLocator);
  //     // await this.clickOnLocator(CommonLocators.SelectApprovedLocator);
  //     // await this.waitForTime(15000)
  //     // await this.waitForLocator("(//p[normalize-space()='Success'])[1]")
  //     // await this.waitForLocator("(//button[normalize-space()='Close'])[1]");
  //     // await this.clickOnLocator("(//button[normalize-space()='Close'])[1]");
  // }
  // async selectCreatedCompanies(companyEmails: string[]): Promise<void> {
  //   // Step 1: Switch view to "Company CRM Details"
  //   await this.waitForLocator(CommonLocators.allValidCompaniesLocator);
  //   await this.clickOnLocator(CommonLocators.allValidCompaniesLocator);
  //   await this.waitForLocator("(//span[normalize-space()='Company CRM Details'])[1]");
  //   await this.clickOnLocator("(//span[normalize-space()='Company CRM Details'])[1]");

  //   // Step 2: For each created company, update match types
  //   for (const email of companyEmails) {
  //     const checkboxXPath = `//tr[.//a[normalize-space(text())="${email}"]]//input[@type="checkbox"]`;
  //     await this.waitForLocator(checkboxXPath);
  //     await this.clickOnLocator(checkboxXPath);

  //     const matchTypes = [
  //       CommonLocators.SelectBlockedLocator,
  //       CommonLocators.SelectAutoLocator,
  //       CommonLocators.SelectApprovedLocator
  //     ];

  //     for (const typeLocator of matchTypes) {
  //       await this.waitForTextStrict(CommonLocators.updatebuttonLocator);
  //       await this.clickOnTextStrict(CommonLocators.updatebuttonLocator);
  //       await this.waitForTextStrict(CommonLocators.UpdateCRMCompanyMatches);
  //       await this.clickOnTextStrict(CommonLocators.UpdateCRMCompanyMatches);
  //       await this.waitForLocator(typeLocator);
  //       await this.clickOnLocator(typeLocator);
  //       await this.waitForTime(15000); // Ideally wait for success toast instead
  //       await this.waitForLocator("(//p[normalize-space()='Success'])[1]");
  //       await this.waitForLocator("(//button[normalize-space()='Close'])[1]");
  //       await this.clickOnLocator("(//button[normalize-space()='Close'])[1]");
  //     }
  //   }
  // }

  async generateUniqueEmail(record: string): Promise<string> {
    const randomNumbers = Math.floor(100000 + Math.random() * 900000);
    if (record === 'contact') {
      return `exportedcontact${randomNumbers}@export.com`;
    } else if (record === 'company') {
      return `exportedcompany${randomNumbers}.com`;
    }
    throw new Error("Invalid record type");
  }
  async uncheckTheCheckboxIfChecked(checkboxLocator: string): Promise<void> {
    try {
      await this.waitForTime(5000);
      console.log(`Unchecking the checkbox if it is already checked...`);

      const checkbox = this.page.locator(checkboxLocator);

      // Check if the checkbox is already checked
      const isChecked = await checkbox.isChecked();

      if (isChecked) {
        await checkbox.uncheck();
        console.log(`Checkbox with locator "${checkboxLocator}" was checked. Now it is unchecked.`);
      } else {
        console.log(`Checkbox with locator "${checkboxLocator}" is already unchecked. No action needed.`);
      }
    } catch (error) {
      console.error(`Error while interacting with the checkbox:, error`);
      throw error;
    }
  }

  async navigateToLoginPage() {
    try {
      console.log('Navigating to login page');
      await this.navigateTo(config.url + '/login');
    } catch (error) {
      console.error('Error navigating to login page:', error);
      throw error;
    }
  }

  async verifyLoginPageLoaded() {
    try {
      console.log('Verifying login page is loaded');
      await this.waitForHeading('Welcome back.');
    } catch (error) {
      console.error('Error verifying login page loaded:', error);
      throw error;
    }
  }

  async fillLoginForm(email: string, password: string) {
    try {
      console.log(`Filling login form with email: ${email}`);
      await this.fillTextbox('Email address', email);
      await this.fillTextbox('Password', password);
    } catch (error) {
      console.error('Error filling login form:', error);
      throw error;
    }
  }

  async submitLoginForm() {
    try {
      console.log('Submitting login form');
      await this.clickOnButton('Login');
    } catch (error) {
      console.error('Error submitting login form:', error);
      throw error;
    }
  }

  async verifyLoginError(errorMessage: string) {
    try {
      console.log(`Verifying login error: ${errorMessage}`);
      await this.waitForText(errorMessage);
    } catch (error) {
      console.error(`Error verifying login error message "${errorMessage}":`, error);
      throw error;
    }
  }

  async verifyDashboardLoaded() {
    try {
      console.log('Verifying dashboard is loaded after login');
      await this.waitingForURL('https://sponsaro.vercel.app/sponsor/**');
    } catch (error) {
      console.error('Error verifying dashboard loaded:', error);
      throw error;
    }
  }

  async verifyStillOnLoginPage() {
    try {
      console.log('Verifying user is still on the login page');
      await this.waitForTime(2000);
      await this.waitForHeading('Welcome back.');
    } catch (error) {
      console.error('Error: user navigated away from login page unexpectedly', error);
      throw error;
    }
  }

};