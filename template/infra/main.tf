# A sample that creates nothing: replace it with the first real resource, and
# follow README.md then.
resource "terraform_data" "greeting" {
  input = "Hello, ${var.name}!"
}
