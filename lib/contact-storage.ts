import type { Contact, ParsedContact } from "./contact-parser"

export class ContactStorage {
  private static CONTACTS_KEY = "tanishim_contacts"

  private static isClient(): boolean {
    return typeof window !== "undefined"
  }

  static getContacts(userId: string): Contact[] {
    if (!this.isClient()) return []

    console.log("[v0] Getting contacts for user:", userId)
    const contactsStr = localStorage.getItem(this.CONTACTS_KEY)
    const allContacts: Contact[] = contactsStr ? JSON.parse(contactsStr) : []
    const userContacts = allContacts.filter((c) => c.userId === userId)
    console.log("[v0] Found contacts:", userContacts.length)
    return userContacts
  }

  static getContactById(id: string, userId: string): Contact | null {
    const contacts = this.getContacts(userId)
    return contacts.find((c) => c.id === id) || null
  }

  static addContact(userId: string, parsedContact: ParsedContact): Contact {
    if (!this.isClient()) {
      throw new Error("Cannot add contact on server")
    }

    console.log("[v0] Adding contact for user:", userId, parsedContact)
    const contactsStr = localStorage.getItem(this.CONTACTS_KEY)
    const allContacts: Contact[] = contactsStr ? JSON.parse(contactsStr) : []

    const newContact: Contact = {
      id: crypto.randomUUID(),
      userId,
      ...parsedContact,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    allContacts.push(newContact)
    localStorage.setItem(this.CONTACTS_KEY, JSON.stringify(allContacts))
    console.log("[v0] Contact added successfully:", newContact.id)

    return newContact
  }

  static updateContact(id: string, userId: string, updates: Partial<ParsedContact>): Contact | null {
    if (!this.isClient()) return null

    console.log("[v0] Updating contact:", id, updates)
    const contactsStr = localStorage.getItem(this.CONTACTS_KEY)
    const allContacts: Contact[] = contactsStr ? JSON.parse(contactsStr) : []

    const index = allContacts.findIndex((c) => c.id === id && c.userId === userId)
    if (index === -1) {
      console.log("[v0] Contact not found")
      return null
    }

    allContacts[index] = {
      ...allContacts[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }

    localStorage.setItem(this.CONTACTS_KEY, JSON.stringify(allContacts))
    console.log("[v0] Contact updated successfully")
    return allContacts[index]
  }

  static deleteContact(id: string, userId: string): boolean {
    if (!this.isClient()) return false

    console.log("[v0] Deleting contact:", id)
    const contactsStr = localStorage.getItem(this.CONTACTS_KEY)
    const allContacts: Contact[] = contactsStr ? JSON.parse(contactsStr) : []

    const filteredContacts = allContacts.filter((c) => !(c.id === id && c.userId === userId))

    if (filteredContacts.length === allContacts.length) {
      console.log("[v0] Contact not found")
      return false
    }

    localStorage.setItem(this.CONTACTS_KEY, JSON.stringify(filteredContacts))
    console.log("[v0] Contact deleted successfully")
    return true
  }

  static searchContacts(userId: string, query: string): Contact[] {
    console.log("[v0] Searching contacts with query:", query)
    const contacts = this.getContacts(userId)

    if (!query.trim()) {
      return contacts
    }

    const lowerQuery = query.toLowerCase().trim()
    const queryWords = lowerQuery.split(/\s+/)

    // Score each contact based on relevance
    const scoredContacts = contacts.map((contact) => {
      let score = 0
      const searchableText = [
        contact.ism,
        contact.raqami,
        contact.qayerdaTanishilgan,
        contact.qandayFoydasi,
        contact.bizningSFoydamiz,
      ]
        .join(" ")
        .toLowerCase()

      // Exact match in name gets highest score
      if (contact.ism.toLowerCase().includes(lowerQuery)) {
        score += 100
      }

      // Check each word in query
      queryWords.forEach((word) => {
        if (word.length < 2) return

        // Exact word match
        if (searchableText.includes(word)) {
          score += 10
        }

        // Fuzzy match - check if word is similar (simple approach)
        const words = searchableText.split(/\s+/)
        words.forEach((textWord) => {
          if (this.isSimilar(word, textWord)) {
            score += 5
          }
        })
      })

      // Bonus for matches in specific fields
      if (contact.qandayFoydasi.toLowerCase().includes(lowerQuery)) {
        score += 20
      }
      if (contact.qayerdaTanishilgan.toLowerCase().includes(lowerQuery)) {
        score += 15
      }

      return { contact, score }
    })

    // Filter out contacts with no matches and sort by score
    const results = scoredContacts
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.contact)

    console.log("[v0] Search results:", results.length)
    return results
  }

  private static isSimilar(str1: string, str2: string): boolean {
    if (str1 === str2) return true
    if (str1.length < 3 || str2.length < 3) return false

    // Check if one string contains most of the other
    const longer = str1.length > str2.length ? str1 : str2
    const shorter = str1.length > str2.length ? str2 : str1

    if (longer.includes(shorter)) return true

    // Simple Levenshtein-like check: allow 1-2 character differences
    const maxDiff = Math.floor(shorter.length * 0.3)
    let differences = 0

    for (let i = 0; i < Math.min(str1.length, str2.length); i++) {
      if (str1[i] !== str2[i]) differences++
      if (differences > maxDiff) return false
    }

    return differences <= maxDiff
  }
}
