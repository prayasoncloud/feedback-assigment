output "vpc_id" {
  value = aws_vpc.main.id
}

output "api_gateway_query_url" {
  description = "HTTP endpoint for GraphQL Queries (Lambda)"
  value       = "${aws_apigatewayv2_api.graphql_http.api_endpoint}/graphql"
}

output "ecs_alb_dns" {
  description = "ALB DNS for GraphQL Mutations and WebSocket Subscriptions"
  value       = var.enable_ecs ? "http://${aws_lb.main[0].dns_name}" : "disabled (set enable_ecs=true)"
}

output "rds_endpoint" {
  description = "RDS PostgreSQL endpoint"
  value       = var.enable_rds ? aws_db_instance.postgres[0].address : "disabled (set enable_rds=true)"
}

output "s3_bucket_name" {
  value = aws_s3_bucket.frontend.id
}

output "frontend_url" {
  value = var.enable_cloudfront ? "https://${aws_cloudfront_distribution.frontend[0].domain_name}" : "http://${aws_s3_bucket_website_configuration.frontend[0].website_endpoint}"
}
