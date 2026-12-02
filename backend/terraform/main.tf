provider "aws" {
  region = "us-east-2"
}

data "aws_caller_identity" "current" {}

data "aws_iam_policy_document" "dev_assume_role_policy" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type = "AWS"
      identifiers = [
        "arn:aws:iam::${data.aws_caller_identity.current.account_id}:user/goop-dev",
      ]
    }
  }
}

resource "aws_iam_role" "s3files" {
  name               = "s3files"
  assume_role_policy = data.aws_iam_policy_document.dev_assume_role_policy.json
}