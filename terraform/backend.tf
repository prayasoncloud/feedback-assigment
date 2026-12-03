terraform {
  backend "s3" {
    bucket = "feedback-app-tfstate-355221937980"
    key    = "feedback-app/terraform.tfstate"
    region = "ap-southeast-2"
  }
}
