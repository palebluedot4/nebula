output "greeting" {
  type        = string
  description = "The greeting."
  value       = terraform_data.greeting.output
}
