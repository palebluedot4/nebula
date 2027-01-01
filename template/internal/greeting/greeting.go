// Package greeting is a sample: the first real package replaces it.
package greeting

// For returns a greeting for name, or for the reader if name is empty.
func For(name string) string {
	if name == "" {
		return "Hello, you"
	}
	return "Hello, " + name
}
