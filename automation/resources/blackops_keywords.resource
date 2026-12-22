*** Settings ***
Documentation       Reusable Robot Framework keywords for Blackops Tactical Registry training suite.
Library             SeleniumLibrary
Library             Collections
Library             String
Library             ../libraries/ExcelControlLibrary.py


*** Variables ***
${EXCEL_FILE}               ${CURDIR}/../test_control.xlsx
${BASE_URL}                 https://blackops-web-five.vercel.app
${BROWSER}                  chrome
${TIMEOUT}                  20s
${ADMIN_EMAIL}              alpha.command@blackops.org
${ADMIN_PASSWORD}           ${EMPTY}
${CREATED_PERSONNEL_CODE}   ${EMPTY}


*** Keywords ***
Load Excel Settings
    [Documentation]    Reads runtime Config values from test_control.xlsx while preserving CLI overrides.
    ${cfg}=    Get Excel Config    ${EXCEL_FILE}
    ${url_override}=    Get Variable Value    ${OVERRIDE_BASE_URL}    ${EMPTY}
    ${browser_override}=    Get Variable Value    ${OVERRIDE_BROWSER}    ${EMPTY}
    ${email_override}=    Get Variable Value    ${OVERRIDE_EMAIL}    ${EMPTY}
    ${pass_override}=    Get Variable Value    ${OVERRIDE_PASSWORD}    ${EMPTY}

    ${resolved_url}=    Set Variable If    '${url_override}' != ''    ${url_override}    ${cfg}[BASE_URL]
    ${resolved_browser}=    Set Variable If    '${browser_override}' != ''    ${browser_override}    ${cfg}[BROWSER]
    ${resolved_email}=    Set Variable If    '${email_override}' != ''    ${email_override}    ${cfg}[ADMIN_EMAIL]
    ${resolved_password}=    Set Variable If    '${pass_override}' != ''    ${pass_override}    ${cfg}[ADMIN_PASSWORD]

    Set Suite Variable    ${BASE_URL}    ${resolved_url}
    Set Suite Variable    ${BROWSER}    ${resolved_browser}
    Set Suite Variable    ${TIMEOUT}    ${cfg}[TIMEOUT]
    Set Suite Variable    ${ADMIN_EMAIL}    ${resolved_email}
    Set Suite Variable    ${ADMIN_PASSWORD}    ${resolved_password}
    Set Selenium Timeout    ${TIMEOUT}

Open Blackops Website
    [Documentation]    Opens the Blackops website at 1440x900 so responsive navbar links stay visible.
    Open Browser    ${BASE_URL}    ${BROWSER}
    Set Window Size    1440    900
    Wait Until Element Is Visible    xpath://h1[contains(., "Blackops Tactical Registry")]    timeout=${TIMEOUT}
    Wait Until Page Does Not Contain    Verifying encrypted session...    timeout=${TIMEOUT}

Navigate To Personnel Page
    [Documentation]    Navigates to /personnel via the main navigation bar.
    Click Element    xpath://nav[@aria-label="Main navigation"]//a[@href="/personnel"]
    Wait Until Element Is Visible    xpath://h1[normalize-space()="Personnel Registry"]    timeout=${TIMEOUT}
    Wait Until Location Contains    /personnel    timeout=${TIMEOUT}

Login From Personnel Page
    [Documentation]    Clicks Sign in to Edit, authenticates via encrypted session login, and returns to /personnel.
    Should Not Be Empty
    ...    ${ADMIN_PASSWORD}
    ...    msg=Admin password is required. Set BLACKOPS_ADMIN_PASSWORD env var or ADMIN_PASSWORD in test_control.xlsx Config sheet.

    ${sign_in_edit}=    Set Variable    xpath://a[contains(@href, "/login") and contains(., "Sign in to Edit")]
    ${header_login}=    Set Variable    xpath://header//a[contains(@href, "/login") and contains(., "Login")]
    ${has_sign_in_edit}=    Run Keyword And Return Status    Wait Until Element Is Visible    ${sign_in_edit}    timeout=5s
    IF    ${has_sign_in_edit}
        Click Element    ${sign_in_edit}
    ELSE
        Click Element    ${header_login}
    END

    Wait Until Element Is Visible    xpath://input[@type="email"]    timeout=${TIMEOUT}
    Input Text    xpath://input[@type="email"]    ${ADMIN_EMAIL}
    Input Password    xpath://input[@placeholder="Enter command password"]    ${ADMIN_PASSWORD}
    Click Button    xpath://button[@type="submit" and contains(., "Authenticate Session")]

    Wait Until Element Is Visible    xpath://header//button[contains(., "Logout")]    timeout=${TIMEOUT}
    Wait Until Location Contains    /personnel    timeout=${TIMEOUT}
    Wait Until Element Is Visible    xpath://button[contains(., "Add Personnel")]    timeout=${TIMEOUT}

Select Searchable Option
    [Documentation]    Opens a SearchableSelect combobox inside the active dialog, types to filter, and selects the exact option.
    [Arguments]    ${field_name}    ${option_value}
    ${trigger}=    Set Variable    xpath://div[@role="dialog"]//button[@data-field="${field_name}"]
    Wait Until Element Is Enabled    ${trigger}    timeout=${TIMEOUT}
    Click Element    ${trigger}
    ${search_box}=    Set Variable    xpath://div[@role="dialog"]//input[@data-search-input="${field_name}"]
    Wait Until Element Is Visible    ${search_box}    timeout=${TIMEOUT}
    Input Text    ${search_box}    ${option_value}
    ${option_btn}=    Set Variable    xpath://div[@role="dialog"]//button[@data-option-value="${option_value}"]
    Wait Until Element Is Visible    ${option_btn}    timeout=${TIMEOUT}
    Click Element    ${option_btn}

Add Temporary Personnel
    [Documentation]    Creates a new personnel record using values from PersonnelData sheet and verifies it appears.
    [Arguments]    ${data}
    ${code}=    Set Variable    ${data}[GENERATED_CODE]
    ${full_name}=    Set Variable    ${data}[FULL_NAME]

    Click Button    xpath://button[contains(., "Add Personnel")]
    Wait Until Element Is Visible    xpath://div[@role="dialog" and @aria-label="Add New Personnel"]    timeout=${TIMEOUT}

    # Verify dependent cascading fields start disabled (greyed out) before selecting parents
    Element Should Be Disabled    xpath://div[@role="dialog"]//button[@data-field="group_code"]
    Element Should Be Disabled    xpath://div[@role="dialog"]//button[@data-field="sub_group_code"]
    Element Should Be Disabled    xpath://div[@role="dialog"]//button[@data-field="rank_code"]
    Element Should Be Disabled    xpath://div[@role="dialog"]//button[@data-field="gadget_1_code"]
    Element Should Be Disabled    xpath://div[@role="dialog"]//button[@data-field="gadget_2_code"]

    ${code_input}=    Set Variable    xpath://div[@role="dialog"]//label[.//span[normalize-space()="Code *"]]//input
    Click Element    ${code_input}
    Press Keys    ${code_input}    CTRL+a    BACKSPACE
    Input Text    ${code_input}    ${code}    clear=${False}
    Textfield Value Should Be    ${code_input}    ${code}

    Input Text    xpath://div[@role="dialog"]//input[@placeholder="Operator full name"]    ${full_name}
    Input Text    xpath://div[@role="dialog"]//input[@placeholder="Callsign / alias"]    ${data}[NICKNAME]

    IF    '${data}[COUNTRY_CODE]' != ''
        Select Searchable Option    country_code    ${data}[COUNTRY_CODE]
    END
    IF    '${data}[FACTION_CODE]' != ''
        Select Searchable Option    faction_code    ${data}[FACTION_CODE]
        Element Should Be Enabled    xpath://div[@role="dialog"]//button[@data-field="group_code"]
        Element Should Be Enabled    xpath://div[@role="dialog"]//button[@data-field="rank_code"]
        Element Should Be Disabled    xpath://div[@role="dialog"]//button[@data-field="sub_group_code"]
    END
    IF    '${data}[CLASS_CODE]' != ''
        Select Searchable Option    class_code    ${data}[CLASS_CODE]
        Element Should Be Enabled    xpath://div[@role="dialog"]//button[@data-field="gadget_1_code"]
        Element Should Be Enabled    xpath://div[@role="dialog"]//button[@data-field="gadget_2_code"]
    END

    Input Text    xpath://div[@role="dialog"]//textarea    ${data}[DESCRIPTION]
    Click Button    xpath://div[@role="dialog"]//button[@type="submit" and contains(., "Save Personnel")]

    Wait Until Page Does Not Contain Element    xpath://div[@role="dialog" and @aria-label="Add New Personnel"]    timeout=${TIMEOUT}
    Set Test Variable    ${CREATED_PERSONNEL_CODE}    ${code}

    ${card_locator}=    Set Variable    xpath://div[contains(@class, "rounded-xl") and .//div[normalize-space()="${code}"]]
    ${appeared}=    Run Keyword And Return Status    Wait Until Element Is Visible    ${card_locator}    timeout=5s
    IF    not ${appeared}
        Reload Page
        Wait Until Element Is Visible    xpath://h1[normalize-space()="Personnel Registry"]    timeout=${TIMEOUT}
    END

    # Filter using the client-side search box to isolate and verify the created card
    ${search_input}=    Set Variable    xpath://input[@placeholder="Search code, name, nickname..."]
    Wait Until Element Is Visible    ${search_input}    timeout=${TIMEOUT}
    Press Keys    ${search_input}    CTRL+a    BACKSPACE
    Input Text    ${search_input}    ${code}    clear=${False}

    Wait Until Element Is Visible    ${card_locator}    timeout=${TIMEOUT}
    Wait Until Page Contains    ${full_name}    timeout=${TIMEOUT}
    RETURN    ${code}

Delete Temporary Personnel
    [Documentation]    Deletes the exact personnel card matching ${code} and verifies it is removed.
    [Arguments]    ${code}
    ${card_locator}=    Set Variable    xpath://div[contains(@class, "rounded-xl") and .//div[normalize-space()="${code}"]]
    ${card_delete_btn}=    Set Variable    ${card_locator}//button[@title="Delete Personnel"]
    Wait Until Element Is Visible    ${card_delete_btn}    timeout=${TIMEOUT}
    Click Button    ${card_delete_btn}

    ${confirm_dialog}=    Set Variable    xpath://div[@role="dialog" and @aria-label="Confirm Deletion"]
    Wait Until Element Is Visible    ${confirm_dialog}    timeout=${TIMEOUT}
    Element Should Contain    ${confirm_dialog}    ${code}

    Click Button    ${confirm_dialog}//button[contains(., "Delete Permanently")]
    Wait Until Page Does Not Contain Element    ${confirm_dialog}    timeout=${TIMEOUT}
    ${disappeared}=    Run Keyword And Return Status    Wait Until Page Does Not Contain Element    ${card_locator}    timeout=5s
    IF    not ${disappeared}
        Reload Page
        Wait Until Element Is Visible    xpath://h1[normalize-space()="Personnel Registry"]    timeout=${TIMEOUT}
        ${search_input}=    Set Variable    xpath://input[@placeholder="Search code, name, nickname..."]
        Wait Until Element Is Visible    ${search_input}    timeout=${TIMEOUT}
        Press Keys    ${search_input}    CTRL+a    BACKSPACE
        Input Text    ${search_input}    ${code}    clear=${False}
        Wait Until Page Does Not Contain Element    ${card_locator}    timeout=${TIMEOUT}
    END
    Set Test Variable    ${CREATED_PERSONNEL_CODE}    ${EMPTY}

Navigate To Data Audit Page
    [Documentation]    Navigates to /audit via the main navigation bar and verifies the completeness inspector loads.
    Click Element    xpath://nav[@aria-label="Main navigation"]//a[@href="/audit"]
    Wait Until Location Contains    /audit    timeout=${TIMEOUT}
    Wait Until Element Is Visible    xpath://h1[contains(., "Data Audit")]    timeout=${TIMEOUT}
    Wait Until Page Contains    Database Completeness Inspector    timeout=${TIMEOUT}

Logout And Verify Read Only Mode
    [Documentation]    Logs out from the header and verifies the UI returns to READ-ONLY mode.
    Wait Until Element Is Visible    xpath://header//button[contains(., "Logout")]    timeout=${TIMEOUT}
    Click Button    xpath://header//button[contains(., "Logout")]
    Wait Until Element Is Visible    xpath://header//a[contains(@href, "/login") and contains(., "Login")]    timeout=${TIMEOUT}
    Wait Until Page Does Not Contain Element    xpath://header//button[contains(., "Logout")]    timeout=${TIMEOUT}
    Wait Until Page Contains    READ-ONLY    timeout=${TIMEOUT}

Cleanup Personnel And Close Browser
    [Documentation]    Safety teardown: deletes any leftover temporary test personnel if the test failed mid-way, then closes browsers.
    IF    '${CREATED_PERSONNEL_CODE}' != ''
        Log    Safety cleanup triggered for leftover test record: ${CREATED_PERSONNEL_CODE}    WARN
        Run Keyword And Ignore Error    Go To    ${BASE_URL}/personnel
        Run Keyword And Ignore Error    Wait Until Element Is Visible    xpath://input[@placeholder="Search code, name, nickname..."]    timeout=10s
        Run Keyword And Ignore Error    Input Text    xpath://input[@placeholder="Search code, name, nickname..."]    ${CREATED_PERSONNEL_CODE}
        ${exists}=    Run Keyword And Return Status
        ...    Wait Until Element Is Visible
        ...    xpath://div[contains(@class, "rounded-xl") and .//div[normalize-space()="${CREATED_PERSONNEL_CODE}"]]//button[@title="Delete Personnel"]
        ...    timeout=5s
        IF    ${exists}
            Run Keyword And Ignore Error    Delete Temporary Personnel    ${CREATED_PERSONNEL_CODE}
        END
    END
    Close All Browsers
