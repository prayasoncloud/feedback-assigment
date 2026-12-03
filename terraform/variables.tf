variable "aws_region" {
  description = "AWS region for deployment"
  type        = string
  default     = "ap-southeast-2"
}

variable "project_name" {
  description = "Project prefix for resource naming"
  type        = string
  default     = "feedback-app"
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
  default     = "10.0.0.0/16"
}

variable "ecr_repo_url" {
  description = "Existing ECR repository URI"
  type        = string
  default     = "355221937980.dkr.ecr.ap-southeast-2.amazonaws.com/feedback-ecs"
}

variable "image_tag" {
  description = "Docker image tag in ECR"
  type        = string
  default     = "latest"
}

variable "enable_rds" {
  description = "Toggle RDS PostgreSQL creation to avoid idle charges"
  type        = bool
  default     = false
}

variable "enable_ecs" {
  description = "Toggle ECS Fargate and ALB creation to avoid idle charges"
  type        = bool
  default     = false
}

variable "enable_cloudfront" {
  description = "Toggle CloudFront distribution (requires AWS account verification on new Free Plan accounts)"
  type        = bool
  default     = false
}