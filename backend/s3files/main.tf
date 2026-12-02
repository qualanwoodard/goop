provider "aws" {
  region = "us-east-2"
}

variable "app_role" {
  type    = string
  default = "s3files"
}

data "aws_caller_identity" "current" {}

resource "aws_s3_bucket" "files" {
  bucket = "goop-s3files-dev-${data.aws_caller_identity.current.account_id}"
}

data "aws_iam_policy_document" "files_policy" {
  statement {
    actions   = [
      "s3:CreateBucket",
      "s3:DeleteBucket",
      "s3:Get*",
      "s3:ListBucket*",
    ]
    resources = [aws_s3_bucket.files.arn]
  }
}

resource "aws_iam_role_policy" "files_policy" {
  name   = "s3files-bucket-access"
  role   = var.app_role
  policy = data.aws_iam_policy_document.files_policy.json
}
