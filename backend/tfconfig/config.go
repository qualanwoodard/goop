package tfconfig

import (
	"encoding/json"
	"fmt"
	"reflect"
	"strings"
)

type terraformState struct {
	Version   int `json:"version"`
	Resources []struct {
		Module    string `json:"module"`
		Mode      string `json:"mode"`
		Type      string `json:"type"`
		Name      string `json:"name"`
		Instances []struct {
			IndexKey   json.RawMessage            `json:"index_key"`
			Deposed    string                     `json:"deposed"`
			Attributes map[string]json.RawMessage `json:"attributes"`
		} `json:"instances"`
	} `json:"resources"`
}

// Decode fills a project's config struct from Terraform state using terraform tags.
// Tags address top-level, unindexed managed resource attributes: type.name.attribute.
// dest must be a non-nil pointer to a struct. It is only updated on success.
func Decode(data []byte, dest any) error {
	target := reflect.ValueOf(dest)
	if target.Kind() != reflect.Pointer || target.IsNil() || target.Elem().Kind() != reflect.Struct {
		return fmt.Errorf("Terraform config destination must be a non-nil pointer to a struct")
	}
	var state terraformState
	if err := json.Unmarshal(data, &state); err != nil {
		return fmt.Errorf("parse Terraform state: %w", err)
	}
	if state.Version != 4 {
		return fmt.Errorf("unsupported Terraform state version %d (expected 4)", state.Version)
	}
	value := reflect.New(target.Elem().Type()).Elem()
	value.Set(target.Elem())
	if err := populate(value, state); err != nil {
		return err
	}
	target.Elem().Set(value)
	return nil
}

func populate(value reflect.Value, state terraformState) error {
	for i := 0; i < value.NumField(); i++ {
		field := value.Field(i)
		definition := value.Type().Field(i)
		tag := definition.Tag.Get("terraform")
		if tag == "" {
			if field.Kind() == reflect.Struct {
				if err := populate(field, state); err != nil {
					return err
				}
			}
			continue
		}
		attribute, err := state.attribute(tag)
		if err != nil {
			return fmt.Errorf("config field %s: %w", definition.Name, err)
		}
		if !field.CanSet() {
			return fmt.Errorf("config field %s is not exported", definition.Name)
		}
		if err := json.Unmarshal(attribute, field.Addr().Interface()); err != nil {
			return fmt.Errorf("decode Terraform attribute %s for %s: %w", tag, definition.Name, err)
		}
	}
	return nil
}

func (state terraformState) attribute(tag string) (json.RawMessage, error) {
	parts := strings.Split(tag, ".")
	if len(parts) != 3 {
		return nil, fmt.Errorf("invalid Terraform tag %q; expected type.name.attribute", tag)
	}
	var attributes []map[string]json.RawMessage
	for _, resource := range state.Resources {
		if resource.Module != "" || resource.Mode != "managed" || resource.Type != parts[0] || resource.Name != parts[1] {
			continue
		}
		for _, instance := range resource.Instances {
			if instance.Deposed != "" {
				continue
			}
			if len(instance.IndexKey) != 0 && string(instance.IndexKey) != "null" {
				return nil, fmt.Errorf("Terraform tag %s cannot reference an indexed resource", tag)
			}
			attributes = append(attributes, instance.Attributes)
		}
	}
	if len(attributes) != 1 {
		return nil, fmt.Errorf("Terraform tag %s requires one resource instance; found %d", tag, len(attributes))
	}
	attribute, ok := attributes[0][parts[2]]
	if !ok || string(attribute) == "null" {
		return nil, fmt.Errorf("Terraform attribute %s is missing or null", tag)
	}
	return attribute, nil
}
