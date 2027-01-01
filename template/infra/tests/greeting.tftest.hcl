run "greets_by_name" {
  variables {
    name = "Ada"
  }

  assert {
    condition     = output.greeting == "Hello, Ada!"
    error_message = "The greeting is \"${output.greeting}\", not \"Hello, Ada!\"."
  }
}

run "refuses_a_blank_name" {
  command = plan

  variables {
    name = " "
  }

  expect_failures = [var.name]
}
