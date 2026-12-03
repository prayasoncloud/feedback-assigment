resource "null_resource" "lambda_package" {
  triggers = {
    handler_hash = filemd5("${path.module}/../backend/dist/lambda/handler.js")
    db_hash      = filemd5("${path.module}/../backend/dist/shared/db.js")
    schema_hash  = filemd5("${path.module}/../backend/dist/shared/schema.js")
  }

  provisioner "local-exec" {
    command = "cd ${path.module}/../backend && zip -rq ${path.module}/lambda_backend.zip dist node_modules package.json"
  }
}

resource "aws_cloudwatch_log_group" "lambda" {
  name              = "/aws/lambda/${var.project_name}-query-fn"
  retention_in_days = 7
}

resource "aws_iam_role" "lambda_exec" {
  name = "${var.project_name}-lambda-role"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action = "sts:AssumeRole"
      Effect = "Allow"
      Principal = {
        Service = "lambda.amazonaws.com"
      }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "lambda_basic" {
  role       = aws_iam_role.lambda_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole"
}

resource "aws_lambda_function" "graphql_query" {
  function_name    = "${var.project_name}-query-fn"
  role             = aws_iam_role.lambda_exec.arn
  handler          = "dist/lambda/handler.handler"
  runtime          = "nodejs22.x"
  filename         = "${path.module}/lambda_backend.zip"
  source_code_hash = fileexists("${path.module}/lambda_backend.zip") ? filebase64sha256("${path.module}/lambda_backend.zip") : null
  timeout          = 15
  memory_size      = 256

  environment {
    variables = {
      NODE_ENV    = "production"
      DB_HOST     = var.enable_rds ? aws_db_instance.postgres[0].address : "localhost"
      DB_PORT     = "5432"
      DB_NAME     = "feedback"
      DB_USER     = "postgres"
      DB_PASSWORD = random_password.db_password.result
      DB_SSL      = "false"
    }
  }

  depends_on = [
    null_resource.lambda_package,
    aws_cloudwatch_log_group.lambda
  ]
}

resource "aws_apigatewayv2_api" "graphql_http" {
  name          = "${var.project_name}-http-api"
  protocol_type = "HTTP"

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["POST", "GET", "OPTIONS"]
    allow_headers = ["content-type", "authorization"]
    max_age       = 300
  }
}

resource "aws_apigatewayv2_integration" "lambda" {
  api_id                 = aws_apigatewayv2_api.graphql_http.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.graphql_query.invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "graphql" {
  api_id    = aws_apigatewayv2_api.graphql_http.id
  route_key = "POST /graphql"
  target    = "integrations/${aws_apigatewayv2_integration.lambda.id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.graphql_http.id
  name        = "$default"
  auto_deploy = true
}

resource "aws_lambda_permission" "apigw" {
  statement_id  = "AllowExecutionFromAPIGateway"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.graphql_query.function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.graphql_http.execution_arn}/*/*"
}