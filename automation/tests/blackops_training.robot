*** Settings ***
Documentation       Blackops Tactical Registry — Robot Framework Training Suite (Excel-Controlled).
Resource            ../resources/blackops_keywords.resource
Suite Setup         Load Excel Settings


*** Test Cases ***
E2E Blackops Personnel Lifecycle And Data Audit
    [Documentation]    TC01: Open website -> Personnel -> Login -> Add Personnel -> Delete Personnel -> Data Audit -> Logout.
    [Tags]    TC01    e2e    critical
    [Teardown]    Cleanup Personnel And Close Browser
    Check Excel Execution Flag    ${EXCEL_FILE}    TC01
    ${person_data}=    Get Personnel Test Data    ${EXCEL_FILE}

    # Step 1: Enter website & visit Personnel page
    Open Blackops Website
    Navigate To Personnel Page

    # Step 2: Login, add a temporary personnel record, then delete that exact record
    Login From Personnel Page
    ${created_code}=    Add Temporary Personnel    ${person_data}
    Log To Console    Created temporary personnel: ${created_code}
    Delete Temporary Personnel    ${created_code}
    Log To Console    Deleted temporary personnel: ${created_code}

    # Step 3: Visit Data Audit page & logout
    Navigate To Data Audit Page
    Logout And Verify Read Only Mode

Verify Public Navigation And Read Only Guards
    [Documentation]    TC02: Verify public pages load and write actions stay locked behind login when signed out.
    [Tags]    TC02    smoke    access-control
    [Teardown]    Close All Browsers
    Check Excel Execution Flag    ${EXCEL_FILE}    TC02

    Open Blackops Website
    Navigate To Personnel Page
    Page Should Contain Element    xpath://a[contains(@href, "/login") and contains(., "Sign in to Edit")]
    Page Should Not Contain Element    xpath://button[contains(., "Add Personnel")]

    Click Element    xpath://nav[@aria-label="Main navigation"]//a[@href="/arsenal"]
    Wait Until Element Is Visible    xpath://h1[contains(., "Arsenal")]    timeout=${TIMEOUT}
    Page Should Contain Element    xpath://a[contains(@href, "/login") and contains(., "Sign in to Edit")]

    Navigate To Data Audit Page
    Page Should Contain Element    xpath://a[contains(@href, "/login") and contains(., "Sign in to Fix")]

Verify Invalid Login Rejection
    [Documentation]    TC03: Verify wrong credentials show an error and never grant admin clearance.
    [Tags]    TC03    auth    negative
    [Teardown]    Close All Browsers
    Check Excel Execution Flag    ${EXCEL_FILE}    TC03

    Open Blackops Website
    Click Element    xpath://header//a[contains(@href, "/login") and contains(., "Login")]
    Wait Until Element Is Visible    xpath://input[@type="email"]    timeout=${TIMEOUT}
    Input Text    xpath://input[@type="email"]    ${ADMIN_EMAIL}
    Input Password    xpath://input[@placeholder="Enter command password"]    wrong-password-123
    Click Button    xpath://button[@type="submit" and contains(., "Authenticate Session")]

    Wait Until Page Contains    Invalid email or password.    timeout=${TIMEOUT}
    Page Should Contain    READ-ONLY
    Page Should Not Contain Element    xpath://header//button[contains(., "Logout")]

Verify Data Audit Filtering In Read Only Mode
    [Documentation]    TC04: Verify Data Audit search and severity filters work in public read-only mode.
    [Tags]    TC04    audit    functional
    [Teardown]    Close All Browsers
    Check Excel Execution Flag    ${EXCEL_FILE}    TC04

    Open Blackops Website
    Navigate To Data Audit Page
    Wait Until Element Is Visible    xpath://input[@placeholder="Search code, name, or gap..."]    timeout=${TIMEOUT}
    Input Text    xpath://input[@placeholder="Search code, name, or gap..."]    F0005
    Wait Until Page Contains    Serpent's Hand    timeout=${TIMEOUT}
