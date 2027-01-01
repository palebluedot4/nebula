variable "name" {
  type        = string
  description = "Who is greeted."

  validation {
    condition     = trimspace(var.name) != ""
    error_message = "The name must not be blank."
  }
}
