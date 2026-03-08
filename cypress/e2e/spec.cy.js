describe('EngageSphere', () => {
  const apiBaseUrl = 'https://whispering-meadow-44853-562f20cee791.herokuapp.com'

  beforeEach(() => {
    cy.setCookie('cookieConsent', 'accepted')
    cy.visit('/')
  })

  context('Core Application Features', () => {
    it('successfully toggles between light and dark themes', () => {
      cy.get('button[aria-label^="theme "]').as('themeButton')

      cy.get('@themeButton')
        .should('have.attr', 'aria-label', 'theme light activated')

      cy.get('@themeButton').click()
      cy.get('@themeButton')
        .should('have.attr', 'aria-label', 'theme dark activated')

      cy.get('@themeButton').click()
      cy.get('@themeButton')
        .should('have.attr', 'aria-label', 'theme light activated')
    })

    it('displays a personalized greeting when a name is entered', () => {
      const testName = 'John Doe'
      const currentDate = new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })

      cy.get('input[placeholder="E.g., John Doe"]').type(testName)

      cy.contains('h2', 'Hi')
        .should('contain', `Hi ${testName}!`)
        .and('contain', currentDate)
    })
  })

  context('Cookie Consent Management', () => {
    beforeEach(() => {
      cy.clearAllCookies()
      cy.visit('/')
      cy.get('[class^="CookieConsent_banner__"]').as('cookieBanner')
    })

    it('hides the cookie banner when the "Accept" button is clicked', () => {
      cy.get('@cookieBanner').should('be.visible')

      cy.contains('button', 'Accept').click()

      cy.get('@cookieBanner').should('not.exist')
    })

    it('hides the cookie banner when the "Decline" button is clicked', () => {
      cy.get('@cookieBanner').should('be.visible')

      cy.contains('button', 'Decline').click()

      cy.get('@cookieBanner').should('not.exist')
    })
  })

  context('Customer List and Data Filtering', () => {
    context('Data Loading and Filtering', () => {
      it('successfully loads the first page of customers on start', () => {
        const mockResponse = {
          customers: [
            {
              id: 1,
              name: 'Jacobs Co',
              employees: 99,
              industry: 'Logistics',
              size: 'Small'
            }
          ],
          pageInfo: {
            currentPage: 1,
            totalPages: 1,
            totalCustomers: 1
          }
        }

        cy.intercept(
          'GET',
          `${apiBaseUrl}/customers?page=1&limit=10&size=All&industry=All`,
          mockResponse
        ).as('initialLoad')

        cy.visit('/')

        cy.wait('@initialLoad').then(({ response }) => {
          expect(response.statusCode).to.equal(200)
          expect(response.body.customers).to.have.length(1)
        })
        cy.get('table').should('be.visible')
        cy.contains('td', 'Jacobs Co').should('be.visible')
      })

      it('updates the customer list when a size filter is selected', () => {
        cy.intercept(
          'GET',
          `${apiBaseUrl}/customers?page=1&limit=10&size=Small&industry=All`
        ).as('sizeFilter')
        cy.get('select#sizeFilter').as('sizeFilterSelect')

        cy.get('@sizeFilterSelect').select('Small')

        cy.wait('@sizeFilter').then(({ response }) => {
          expect(response.statusCode).to.equal(200)
        })
      })

      it('updates the customer list when an industry filter is selected', () => {
        cy.intercept(
          'GET',
          `${apiBaseUrl}/customers?page=1&limit=10&size=All&industry=Technology`
        ).as('industryFilter')
        cy.get('select#industryFilter').as('industryFilterSelect')

        cy.get('@industryFilterSelect').select('Technology')

        cy.wait('@industryFilter').then(({ response }) => {
          expect(response.statusCode).to.equal(200)
        })
      })
    })

    context('Pagination and Display Limits', () => {
      it('loads the next set of customers when the "Next" button is clicked', () => {
        cy.intercept(
          'GET',
          `${apiBaseUrl}/customers?page=2&limit=10&size=All&industry=All`
        ).as('nextPage')

        cy.contains('button', 'Next').click()

        cy.wait('@nextPage').then(({ response }) => {
          expect(response.statusCode).to.equal(200)
        })
      })

      it('updates the number of customers displayed per page', () => {
        cy.intercept(
          'GET',
          `${apiBaseUrl}/customers?page=1&limit=20&size=All&industry=All`
        ).as('paginationLimit')
        cy.get('select[aria-label="Pagination limit"]').as('paginationSelect')

        cy.get('@paginationSelect').select('20')

        cy.wait('@paginationLimit').then(({ response }) => {
          expect(response.statusCode).to.equal(200)
        })
      })
    })
  })

  context('Customer Details Management', () => {
    beforeEach(() => {
      cy.get('button[aria-label^="View company:"]').as('viewCompanyButtons')
    })

    it('navigates to the customer details view', () => {
      cy.get('@viewCompanyButtons')
        .first()
        .invoke('attr', 'aria-label')
        .then((ariaLabel) => {
          const companyName = ariaLabel.replace('View company: ', '')

          cy.get('@viewCompanyButtons').first().click()

          cy.contains('h2', 'Customer Details').should('be.visible')
          cy.contains('Company ID').should('be.visible')
          cy.contains(companyName).should('be.visible')
        })
    })

    it('toggles the visibility of the customer\'s address', () => {
      cy.get('@viewCompanyButtons').first().click()

      cy.contains('button', 'Show address').click()

      cy.contains('button', 'Hide address').should('be.visible')

      cy.contains('button', 'Hide address').click()

      cy.contains('button', 'Show address').should('be.visible')
    })

    it('returns to the customer list view from the details view', () => {
      cy.get('@viewCompanyButtons').first().click()

      cy.contains('button', 'Back').click()

      cy.get('table').should('be.visible')
    })
  })

  context('External Integrations and Data Export', () => {
    it('contains valid links to external resources in the footer', () => {
      const expectedLinks = {
        'Podcast': 'https://open.spotify.com/show/5HFlqWkk6qtgJquUixyuKo',
        'Courses': 'https://talking-about-testing.vercel.app/',
        'Blog': 'https://talkingabouttesting.com',
        'YouTube': 'https://youtube.com/@talkingabouttesting'
      }

      Object.entries(expectedLinks).forEach(([text, url]) => {
        cy.contains('a', text).should('have.attr', 'href', url)
      })
    })

    it('initiates a CSV download when the button is clicked', () => {
      cy.contains('button', 'Download CSV').click()

      cy.readFile('cypress/downloads/customers.csv').should('exist')
    })
  })
})
